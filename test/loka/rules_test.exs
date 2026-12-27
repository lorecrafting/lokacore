defmodule Loka.RulesTest do
  # What the generated rules rely on that a recorded move cannot show: how a mistake fails, and
  # what one rule leaves for the next. The JavaScript itself: kernel/ts/test/elixir.test.ts.
  use ExUnit.Case, async: true
  alias Loka.Rules
  alias Loka.Rules.{Arr, Cell, Coll, Loop, Native, Num, Obj, Text, Untyped, Value}

  test "a rule's answer holds no cell, shares what it left alone, and leaves nothing behind" do
    world = %{"rooms" => %{"a" => [1, 2]}, "clock" => 1}

    assert {:ok, moved} =
             Rules.run(
               fn ->
                 clock = Cell.new(%{"n" => 1})
                 Obj.put(clock, "n", 2)
                 Obj.merge(world, %{"clock" => clock})
               end,
               world
             )

    assert moved == %{"rooms" => %{"a" => [1, 2]}, "clock" => %{"n" => 2}}
    assert :erts_debug.same(moved["rooms"], world["rooms"])
    assert for({{:cell, _}, _} <- Process.get(), do: :left) == []
    assert Process.get(:loka_cells) == nil
  end

  test "a KernelError is its code, also after changes; any other throw or raise is a mistake" do
    fail = fn ->
      Cell.new([])
      Value.throw(Value.error("KernelError", ["invalid_id"]))
    end

    assert Rules.run(fail) == {:error, "invalid_id"}
    assert Process.get(:loka_cells) == nil
    assert_raise RuntimeError, fn -> Rules.run(fn -> raise "a bug" end) end

    # `try` in a rule must not hide a mistake in the translation.
    assert Value.attempt(fn -> Value.throw("x") end, &{:caught, &1}) == {:caught, "x"}
    assert_raise ArgumentError, fn -> Value.attempt(fn -> :erlang.error(:badarg) end, & &1) end
  end

  test "writing to a value that no cell holds raises, since others may hold it" do
    held = Native.parse(~s({"a":1}))
    assert_raise FunctionClauseError, fn -> Obj.put(held, "a", 2) end
    assert_raise FunctionClauseError, fn -> Obj.delete(held, "a") end
    list = Native.parse("[2,1]")
    assert_raise FunctionClauseError, fn -> Arr.push(list, [2]) end
    assert_raise FunctionClauseError, fn -> Arr.sort(list) end
    assert_raise FunctionClauseError, fn -> Arr.reverse(list) end
    assert_raise FunctionClauseError, fn -> Obj.assign(held, [%{"b" => 1}]) end
    assert_raise RuntimeError, ~r/name read of :undefined/, fn -> Obj.get(:undefined, "name") end
    assert_raise RuntimeError, ~r/name read of nil/, fn -> Obj.get(nil, "name") end
  end

  test "a constant is worked out once, and one that kept a cell is refused" do
    name = {__MODULE__, make_ref()}
    assert Cell.constant(name, fn -> Cell.new([1]) end) == [1]
    assert Cell.constant(name, fn -> flunk("worked out twice") end) == [1]

    keeps = fn ->
      cell = Cell.new(1)
      %{"f" => fn -> Cell.read(cell) end}
    end

    assert_raise RuntimeError, "a function kept a cell", fn ->
      Cell.constant({__MODULE__, make_ref()}, keeps)
    end
  end

  test "a WeakMap knows a key by identity, from one rule to the next" do
    weak = Coll.weak({__MODULE__, make_ref()})
    key = %{"id" => String.duplicate("a", 3)}
    Rules.run(fn -> Coll.set(weak, key, Cell.new(["plan"])) end)
    assert Coll.get(weak, key) == ["plan"]

    for change <- [
          fn kept, _ -> Obj.put(kept, "in", 1) end,
          fn _, inner -> Arr.push(inner, [2]) end
        ] do
      assert_raise RuntimeError, "a change to what a WeakMap keeps", fn ->
        Rules.run(fn ->
          inner = Cell.new([1])
          kept = Cell.new(%{"in" => inner})
          Coll.set(weak, %{}, kept)
          assert Arr.at(inner, 0) == 1
          change.(kept, inner)
        end)
      end
    end

    assert Coll.has?(weak, key)
    refute Coll.has?(weak, %{"id" => String.duplicate("a", 3)})
  end

  test "the same object is one object, not one with equal contents" do
    [a, b] = for _ <- 1..2, do: Native.parse(~s({"n":3}))
    assert a == b
    assert Value.same?(a, a)
    refute Value.same?(a, b)
    cell = Cell.new(a)
    assert Value.same?(cell, cell)
    refute Value.same?(cell, Cell.new(a))
    assert Coll.size(Coll.set([a, b, "q", a, "q"])) == 3
    assert Enum.all?([%{}, [], {:map, %{}, 0}, &is_nil/1], &Value.object?/1)
  end

  test "NaN and the infinities compare as numbers do" do
    assert Enum.map([:neg_infinity, -1, 0, nil, 2, :infinity], &Value.less?(&1, 1)) ==
             [true, true, true, true, false, false]

    refute Value.at_most?(:nan, :nan)
    refute Value.less?(:undefined, 1)
    assert Value.at_most?("a", "a")
    assert_raise FunctionClauseError, fn -> Value.less?("a", 1) end
    assert_raise FunctionClauseError, fn -> Value.at_most?("a", 1) end
    assert Value.at_least?(:infinity, :infinity)
    assert Num.largest([1, :infinity, :neg_infinity]) == :infinity
    assert Num.largest([]) == :neg_infinity
    assert Num.largest([:neg_infinity, 3]) == 3
    assert Num.smallest([1, :infinity]) == 1
    assert Num.smallest([1, :neg_infinity]) == :neg_infinity
    assert Num.add(:infinity, 1) == :infinity
    assert Num.add(1, :neg_infinity) == :neg_infinity
    assert Num.add(:nan, 1) == :nan
    assert Num.add(1, :nan) == :nan
    assert Num.add(:infinity, :infinity) == :infinity
    assert Num.subtract(:infinity, :infinity) == :nan
    assert Num.subtract(1, :nan) == :nan
    assert Num.magnitude(:neg_infinity) == :infinity
    assert Num.magnitude(:nan) == :nan
  end

  test "numbers as text and text as numbers, or no answer where Elixir writes one differently" do
    assert Enum.map([1, 2.0, 0.5, 0.0, -1.25], &Num.to_text/1) == ["1", "2", "0.5", "0", "-1.25"]
    assert Num.to_text(9_007_199_254_740_991.0) == "9007199254740991"

    for n <- [1.0e21, 2.0e-5, 1.0e-7],
        do: assert_raise(RuntimeError, ~r/no JavaScript text/, fn -> Num.to_text(n) end)

    assert Enum.map(["12", "-3", "1x", "."], &Text.number/1) == [12, -3, :nan, :nan]
    assert Enum.map([nil, false, true, 4], &Text.number/1) == [0, 0, 1, 4]
    assert Num.safe_integer?(9_007_199_254_740_991)
    refute Num.safe_integer?(9_007_199_254_740_992)
    refute Num.safe_integer?(:nan)
    assert Num.multiply_32(0xFFFFFFFF, 5) == -5
  end

  test "text counts UTF-16 units, and half a pair raises" do
    assert Text.size("a😀") == 3
    assert Text.at("a😀", 0) == "a"
    assert Text.at("abc", 3) == :undefined
    assert Text.slice("é😀b", 1, 3) == "😀"
    assert_raise MatchError, fn -> Text.at("a😀", 1) end
    refute Text.test?(Text.regex("^\\d+$", ""), "12\n")
    refute Text.test?(Text.regex("^\\w$", "u"), "é")
    assert Text.test?(Text.regex("^[\\u4e00-\\u9fff]$", "u"), "道")
    assert_raise FunctionClauseError, fn -> Text.regex("a", "i") end
    assert_raise FunctionClauseError, fn -> Text.regex("[\\S]", "") end
    for p <- ["[]a]", "[^]", "\\v"], do: assert_raise(RuntimeError, fn -> Text.regex(p, "") end)
    assert_raise RuntimeError, fn -> Text.split("a😀", "") end
  end

  test "text the translator would cut or fill differently raises" do
    refused = ~r/no Elixir/
    assert_raise RuntimeError, refused, fn -> Text.split("a1b", Text.regex("(\\d)", "")) end
    assert_raise RuntimeError, refused, fn -> Text.split("ab", Text.regex("x*", "")) end
    assert_raise RuntimeError, refused, fn -> Text.split("ab c", Text.regex("\\b", "")) end
    assert_raise RuntimeError, refused, fn -> Text.number("0b11") end
    assert_raise RuntimeError, refused, fn -> Text.replace_all("abc", "b", "$'") end
  end

  test "an object's keys: whole numbers ascending, then as they were added" do
    o = Native.parse(~s({"b":1,"a":2,"10":3,"2":4,"01":5}))
    assert Obj.keys(o) == ["2", "10", "b", "a", "01"]
    assert Obj.keys(Obj.merge(%{"a" => 0}, o)) == ["2", "10", "a", "b", "01"]
    assert Obj.keys(Obj.without(o, ["b"])) == ["2", "10", "a", "01"]
    refute Map.has_key?(Native.parse(~s({"a":1,"b":2})), :order)
    assert Obj.keys(%{"4294967295" => 1, "4294967294" => 1}) == ["4294967294", "4294967295"]
    assert Obj.keys(Native.parse(~s({"a":1,"4294967295":2}))) == ["a", "4294967295"]
  end

  test "the ends of an array, and a member that is not there" do
    assert Arr.from_end([1, 2], 0) == 1
    assert Arr.replace([1, 2], 2, 3) == [1, 2, 3]
    assert_raise FunctionClauseError, fn -> Arr.replace([1, 2], -1, 3) end
    assert Arr.find_index([1], fn _ -> false end) == -1
    assert Arr.slice([1, 2]) == [1, 2]
    assert Obj.keys([5, 6]) == ["0", "1"]
    assert Obj.has?([5], "0")
    refute Obj.has?([5], "1")
    for scalar <- ["a", 5, true], do: assert(Obj.get(scalar, "x") == :undefined)
    assert Untyped.member([1], "length") == 1
    assert Untyped.member("ab", "x") == :undefined
    assert Text.at("abc", -1) == :undefined
    assert Text.code_point("😀b", 0) == 0x1F600
    assert Enum.map([1, 0, -1], &Num.sign/1) == [1, 0, -1]
  end

  test "a loop reads what its body adds, and stops where the body says" do
    queue = Cell.new([1])

    add = fn n ->
      if n < 4, do: Arr.push(queue, [n + 1])
      if n == 3, do: {:return, n}, else: :next
    end

    assert Loop.each(queue, add) == {:return, 3}
    assert Cell.read(queue) == [1, 2, 3, 4]
    assert Loop.each([1, 2], fn _ -> :break end) == :break
    assert Loop.while(fn -> false end, fn -> flunk("ran") end, fn -> :ok end) == :next
  end

  test "the native functions refuse what the kernel's own refuse" do
    refused = fn f -> Rules.run(f) end
    assert refused.(fn -> Native.f_encode(1.5) end) == {:error, "invalid_canonical"}
    assert refused.(fn -> Native.f_decode("{") end) == {:error, "invalid_json"}
    assert refused.(fn -> Native.f_fromUtf8(<<255>>) end) == {:error, "invalid_json"}
    assert Native.f_encode(Cell.new(%{"b" => 2.0, "a" => [nil]})) == ~s({"a":[null],"b":2})
    assert Native.uint32([0, 1, 2, 3, 4, 5], 1) == 0x01020304

    assert for({a, b} <- [{"a", "a"}, {"a", "b"}, {"b", "a"}], do: Native.f_cmp(a, b)) == [
             0,
             -1,
             1
           ]
  end
end

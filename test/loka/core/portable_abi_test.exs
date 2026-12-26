defmodule Loka.Core.PortableAbiTest do
  # Frozen fixtures from docs/spec/IMPORT.md, read in place and decoded with the stdlib JSON
  # so expected values never pass through the code under test.
  use ExUnit.Case, async: true
  alias Loka.Core.Canonical

  fixture = fn path, sha ->
    bytes = File.read!(path)
    actual = :crypto.hash(:sha256, bytes) |> Base.encode16(case: :lower)
    if actual != sha, do: raise("#{path} hash #{actual}, expected #{sha} (docs/spec/IMPORT.md)")
    JSON.decode!(bytes)
  end

  @vectors fixture.(
             "docs/spec/conformance/numeric-vectors.json",
             "85472ae4e7626ca7326b881766e21ae23dd253c82b5c9d4c8d0c86f89ee168c9"
           )
  test "numeric-vectors: invalid_json" do
    for text <- @vectors["invalid_json"],
        do: assert(Canonical.decode(text) == {:error, :invalid_json}, text)
  end

  test "numeric-vectors: canonical" do
    for %{"input" => input, "expected" => expected} <- @vectors["canonical"] do
      assert {:ok, value} = Canonical.decode(input)
      assert Canonical.encode(value) == {:ok, expected}
    end
  end

  # Catches missing strictness the fixtures do not reach: lowercase surrogate-pair escapes,
  # lone low surrogates, raw control characters, negative range edge, leading zeros,
  # non-ASCII keys, trailing data, missing colon, duplicates spelled with escapes, and
  # a dropped short escape on input.
  test "decode edge cases" do
    assert Canonical.decode(~S(["😀",-9007199254740991])) == {:ok, ["😀", -9_007_199_254_740_991]}

    for text <- [
          ~S(["\udc00"]),
          "[\"\x01\"]",
          "-9007199254740992",
          "01",
          ~S({"é":1}),
          "[1]x",
          ~S({"a":1,"\u0061":2}),
          "[1 2]",
          ~S({"a":1 "b":2}),
          "",
          ~S({"a",1})
        ] do
      assert Canonical.decode(text) == {:error, :invalid_json}, text
    end

    assert Canonical.decode(nil) == {:error, :invalid_json}
    assert Canonical.decode(~S("\b\f\n\r\t\"\\\/")) == {:ok, "\b\f\n\r\t\"\\/"}
  end

  # Catches wrong escapes (uppercase hex, \u0008 for \b, escaping / or non-ASCII) and key
  # order that is not ordinal (numeric-looking keys first, case-insensitive).
  test "encode escapes and key order" do
    value = %{
      "b" => 1,
      "B" => 2,
      "a" => 3,
      "9" => 4,
      "10" => 5,
      "s" => "\x01\x1f\b\t\n\f\r\"\\/\x7f幻"
    }

    assert Canonical.encode(value) ==
             {:ok,
              ~S({"10":5,"9":4,"B":2,"a":3,"b":1,"s":"\u0001\u001f\b\t\n\f\r\"\\/) <> "\x7f幻\"}"}
  end

  # Catches relying on map iteration order: Elixir maps over 32 keys are hash-ordered.
  test "encode sorts keys of large maps" do
    keys = for i <- 10..42, do: "k#{i}"
    expected = "{" <> Enum.map_join(keys, ",", &~s("#{&1}":0)) <> "}"
    assert Canonical.encode(Map.new(keys, &{&1, 0})) == {:ok, expected}
  end

  # Catches an encoder that silently emits floats, unsafe integers, invalid UTF-8 or bad keys.
  test "encode rejects values outside the profile" do
    for v <- [1.5, 9_007_199_254_740_992, <<0xFF>>, %{"é" => 1}, %{a: 1}, :atom] do
      assert Canonical.encode(v) == {:error, :invalid_canonical}, inspect(v)
    end
  end

  # Catches a missing or off-by-one depth limit: without one, how deep a value may nest
  # depends on the host's stack, and the two kernels disagree.
  test "nesting is limited to 128 containers" do
    nest = fn n -> String.duplicate("[", n) <> String.duplicate("]", n) end
    assert {:ok, deepest} = Canonical.decode(nest.(128))
    assert Canonical.encode(deepest) == {:ok, nest.(128)}
    assert Canonical.decode(nest.(129)) == {:error, :invalid_json}
    assert Canonical.encode([deepest]) == {:error, :invalid_canonical}
    assert Canonical.encode(%{"a" => deepest}) == {:error, :invalid_canonical}
  end

  # Expected: printf '%s' '<canonical>' | shasum -a 256
  test "hash is lowercase SHA-256 of the canonical bytes" do
    # '{"a":"x","b":1}'
    assert Canonical.hash(%{"b" => 1, "a" => "x"}) ==
             {:ok, "cdab067e9f3beb32d1252cfd63e492592fecbf591b0d08cadb24bb17f3864246"}

    # '["é幻😀𠀋",-7]': 2-, 3- and 4-byte UTF-8, above U+1FFFF too
    assert Canonical.hash(["é幻😀𠀋", -7]) ==
             {:ok, "6770c1e57b41f706835d6999cca3df572ac681152db03d185adf8916be83fed6"}

    # 55 bytes: the largest message whose padding fits one block
    assert Canonical.hash(String.duplicate("a", 53)) ==
             {:ok, "2ae89a8121a3f9d2709899b414da4c60234316951093ce35f41ce954a09533f4"}

    # a 56-byte message: padding spills into a second block
    assert Canonical.hash(String.duplicate("a", 54)) ==
             {:ok, "9b68496ab8c784a9ed22d25a7e3aada1736d7097061bb3149f3d66f1e22ceeef"}

    # 120 bytes: one whole block read in place, then a padded tail
    assert Canonical.hash(String.duplicate("a", 118)) ==
             {:ok, "decf5e51fc0969aa2a06512dde0d3521a7ecd297ea81212ca626a65d2d4a1716"}
  end

  # Breaks: the bytes or the hash of a tuple differ from the ones Python wrote for elapsed_command_id.json.
  test "elapsed CommandId tuples encode and hash to the independent vectors" do
    for c <- JSON.decode!(File.read!("protocol/fixtures/elapsed_command_id.json")) do
      tuple = [
        "loka-elapsed-command-v1",
        c["run_id"],
        c["world_context_id"],
        c["from"],
        c["until"]
      ]

      assert Canonical.encode(tuple) == {:ok, c["canonical"]}
      assert Canonical.hash(tuple) == {:ok, c["sha256"]}
    end
  end
end

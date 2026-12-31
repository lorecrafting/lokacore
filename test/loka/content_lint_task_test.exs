defmodule Loka.ContentLintTaskTest do
  # What `mix loka.lint` prints and how it exits, whole and with `--faults`, as Build runs it.
  use ExUnit.Case, async: true

  alias Loka.Content.Lint

  @refuses %{"op" => "npc_present", "npc" => "wight"}

  @tag :tmp_dir
  test "mix loka.lint exits 1 on a finding and returns on none", %{tmp_dir: dir} do
    assert_raise ArgumentError, fn -> Mix.Tasks.Loka.Lint.run([dir]) end
    File.write!(Path.join(dir, "cartridge.json"), "{}")
    assert Mix.Tasks.Loka.Lint.run([dir]) == :ok
    # The parent folder holds cartridges but no manifest of its own.
    assert_raise ArgumentError, fn -> Lint.run(Path.dirname(dir)) end
    assert_raise ArgumentError, fn -> Lint.run(Path.join(dir, "missing")) end
    File.mkdir_p!(Path.join(dir, "actions"))
    File.write!(Path.join(dir, "actions/flamma.json"), Jason.encode!(%{"policy" => @refuses}))

    said =
      ExUnit.CaptureIO.capture_io(:stderr, fn ->
        assert catch_exit(Mix.Tasks.Loka.Lint.run([dir])) == {:shutdown, 1}
      end)

    # Break: the finding goes nowhere, or to stdout. A whole line: stderr is shared by async tests.
    assert "actions/flamma.json: policy refuses with no reason" in String.split(said, "\n")
  end

  # Breaks: Build told of an item the player may keep and of a quiet rule, which drown the rest (loka-y2fui), or not told
  # of an item nothing brings in, or of a finding of another kind.
  @tag :tmp_dir
  test "--faults leaves out the two hints and nothing else", %{tmp_dir: dir} do
    for {rel, v} <- %{
          "cartridge.json" => %{},
          "items/rock.json" => %{"location" => %{"in" => "template"}},
          "actions/pull.json" => %{"policy" => @refuses},
          "reactions/toll.json" => %{"steps" => [%{"op" => "fact.assign"}]}
        } do
      File.mkdir_p!(Path.dirname(Path.join(dir, rel)))
      File.write!(Path.join(dir, rel), Jason.encode!(v))
    end

    assert Enum.sort(Lint.run(dir) -- Lint.faults(dir)) == [
             "items/rock.json: nothing takes it out of play",
             ~s(reactions/toll.json: writes state with no narrate step and no "silent": true)
           ]

    said =
      ExUnit.CaptureIO.capture_io(:stderr, fn ->
        assert catch_exit(Mix.Tasks.Loka.Lint.run([dir, "--faults"])) == {:shutdown, 1}
      end)

    lines = String.split(said, "\n")
    assert "items/rock.json: nothing puts it in play" in lines
    assert "actions/pull.json: policy refuses with no reason" in lines
    refute "items/rock.json: nothing takes it out of play" in lines
  end
end

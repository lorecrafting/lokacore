defmodule Loka.ContentPlaceholdersTest do
  # Still to write (docs/system/cartridge.md): a release compile refuses a `~` placeholder.
  # Synchronous: these tests compare whole :stderr captures, and :stderr is one device shared by
  # every test, so an async neighbour's compile error landed in them (loka-kgd.211).
  use ExUnit.Case, async: false

  @moduletag :tmp_dir

  # Break: a release compile ships a `~` the writer never came back to (the check reads only
  # text.json and misses lowered inline prose, or writes the artifact before refusing), or the
  # preview's --allow-placeholders no longer lets the writer run an unfinished cartridge.
  test "mix loka.compile refuses a placeholder, named, unless allowed", %{tmp_dir: tmp} do
    dir = Loka.ContentSource.copy("cartridges/speech_sampler")

    edit = fn rel, change ->
      path = Path.join(dir, rel)
      File.write!(path, JSON.encode!(change.(JSON.decode!(File.read!(path)))))
    end

    edit.("text.json", &Map.put(&1, "dialogue.elder_ward.thank", "~"))
    edit.("areas/village.json", &put_in(&1, ["npcs", "elder", "name"], %{"prose" => "~"}))
    out = Path.join(tmp, "todo.json")

    said =
      ExUnit.CaptureIO.capture_io(:stderr, fn ->
        assert catch_exit(Mix.Tasks.Loka.Compile.run([dir, out])) == {:shutdown, 1}
      end)

    # Each file was rewritten on one line, so both keys sit on line 1 of the file that wrote them.
    assert [_, _] = String.split(said, "\n", trim: true)
    assert said =~ ~r/^error: text\.json:1 .*`~`/m
    assert said =~ ~r/^error: areas\/village\.json:1 .*`~`/m
    refute File.exists?(out)

    ExUnit.CaptureIO.capture_io(:stderr, fn ->
      Mix.Tasks.Loka.Compile.run([dir, out, "--allow-placeholders"])
    end)

    assert JSON.decode!(File.read!(out))["cartridge"]["text"]["npc.elder.name"] == "~"
  end

  # Break (loka-a3juf): a release refused for a line the room does without, so every plain egg needs one written.
  test "a release compile lets a person's own line in a room stay `~`", %{tmp_dir: tmp} do
    dir = Loka.ContentSource.copy("cartridges/speech_sampler")
    path = Path.join(dir, "areas/village.json")
    village = JSON.decode!(File.read!(path))
    blank = %{"prose" => "~"}
    File.write!(path, JSON.encode!(put_in(village, ["npcs", "elder", "room_line"], blank)))
    out = Path.join(tmp, "blank_line.json")

    ExUnit.CaptureIO.capture_io(:stderr, fn -> Mix.Tasks.Loka.Compile.run([dir, out]) end)
    assert JSON.decode!(File.read!(out))["cartridge"]["text"]["npc.elder.room"] == "~"

    # Breaks (review of #959): a name that shares the line's key, or a half-written line, shipped with its `~`.
    text = JSON.decode!(File.read!(Path.join(dir, "text.json")))

    for {elder, said} <- [
          {%{"room_line" => "elder.said", "name" => "elder.said"}, %{"elder.said" => "~"}},
          {%{"room_line" => %{"prose" => "[Elder] waits.\n~"}}, %{}}
        ] do
      File.write!(Path.join(dir, "text.json"), JSON.encode!(Map.merge(text, said)))

      File.write!(
        path,
        JSON.encode!(update_in(village, ["npcs", "elder"], &Map.merge(&1, elder)))
      )

      said =
        ExUnit.CaptureIO.capture_io(:stderr, fn ->
          assert catch_exit(Mix.Tasks.Loka.Compile.run([dir, out])) == {:shutdown, 1}
        end)

      assert said =~ "`~`"
    end
  end

  # Break: a scene ships a literal `~` the player reads, since it lowers to a text value that is
  # not exactly `~` (joined under a written line, or holding the extra space).
  # The line after `:` is where the block holding the `~` starts (`npc: elder` is line 1).
  for {form, lines, at} <- [
        {:joined_twice, "elder: ~\nelder: ~\n- Yes\nelder: Granted.", 2},
        {:under_written, "elder: Written line one.\nelder: ~\n- Yes\nelder: Granted.", 2},
        {:extra_space, "elder:  ~\n- Yes\nelder: Granted.", 2},
        {:in_a_reply, "elder: Asked.\n- Yes\nelder: first\nelder: ~", 4},
        {:narration, "* ~\nelder: Asked.\n- Yes\nelder: Granted.", 2},
        {:reply_narration, "elder: Asked.\n- Yes\n* ~", 4},
        {:nested_prompt, "elder: Asked.\n- Yes\n  elder: ~\n  - In\n    elder: Fine.", 4},
        {:nested_reply, "elder: Asked.\n- Yes\n  elder: Fine.\n  - In\n    elder: ~", 6},
        {:second_speaker, "with: smith\nelder: Asked.\nsmith: ~\n- Yes\nelder: Granted.", 3},
        {:choice, "elder: Asked.\n- ~\nelder: Granted.", 3}
      ] do
    test "a release compile refuses a scene's #{form}", %{tmp_dir: tmp} do
      dir = Loka.ContentSource.copy("cartridges/speech_sampler")
      File.mkdir_p!(Path.join(dir, "scenes"))

      File.write!(
        Path.join(dir, "scenes/still_to_write.scene"),
        "npc: elder\n#{unquote(lines)}\n"
      )

      out = Path.join(tmp, "todo.json")

      said =
        ExUnit.CaptureIO.capture_io(:stderr, fn ->
          assert catch_exit(Mix.Tasks.Loka.Compile.run([dir, out])) == {:shutdown, 1}
        end)

      assert said =~ ~r/^error: scenes\/still_to_write\.scene:#{unquote(at)} .*`~`/m
      refute File.exists?(out)
    end
  end

  # Break: a cutscene paragraph ships its `~`, the check not reaching lowered scene steps.
  test "a release compile refuses a cutscene's placeholder", %{tmp_dir: tmp} do
    dir = Loka.ContentSource.copy("cartridges/scene_sampler")

    File.write!(Path.join(dir, "scenes/bell_rung.cut"), "Written.\n\n~\n---\n")

    File.write!(
      Path.join(dir, "scenes/bell_rung.json"),
      ~s({"on": {"story_point": "lantern_resolved", "outcome": "carry"}, "control": "modal"})
    )

    out = Path.join(tmp, "todo.json")

    said =
      ExUnit.CaptureIO.capture_io(:stderr, fn ->
        assert catch_exit(Mix.Tasks.Loka.Compile.run([dir, out])) == {:shutdown, 1}
      end)

    assert said =~ ~r/^error: scenes\/bell_rung\.cut:3 .*`~`/
    refute File.exists?(out)
  end

  # Break: the line rule over-reaches and refuses written prose that merely holds a `~`.
  test "a `~` inside a written scene line is not a placeholder", %{tmp_dir: tmp} do
    dir = Loka.ContentSource.copy("cartridges/speech_sampler")
    File.mkdir_p!(Path.join(dir, "scenes"))

    File.write!(
      Path.join(dir, "scenes/still_to_write.scene"),
      "npc: elder\nelder: About ~ ten.\n- Yes\nelder: Granted.\n"
    )

    out = Path.join(tmp, "done.json")
    ExUnit.CaptureIO.capture_io(:stderr, fn -> Mix.Tasks.Loka.Compile.run([dir, out]) end)
    assert File.exists?(out)
  end

  # Break: --json moves the printed line (the split loses a place, a column or the order), or
  # writes a file whose rel, line and path do not name the field the line names.
  test "mix loka.compile --json splits the line it prints", %{tmp_dir: tmp} do
    dir = Loka.ContentSource.copy("cartridges/resource_sampler")
    pray = Path.join(dir, "actions/pray.json")
    # The committed file closes its last member on line 32, so the field lands on 33.
    File.write!(pray, String.replace(File.read!(pray), ~r/\n}\n$/, ",\n  \"comand\": \"x\"\n}\n"))
    {out, json} = {Path.join(tmp, "a.json"), Path.join(tmp, "d.json")}

    run = fn args ->
      ExUnit.CaptureIO.capture_io(:stderr, fn ->
        assert catch_exit(Mix.Tasks.Loka.Compile.run([dir, out | args])) == {:shutdown, 1}
      end)
    end

    line = run.([])
    assert run.(["--allow-placeholders", "--json", json]) == line
    assert line =~ ~r/^error: actions\/pray\.json:33 `comand` is not a field here\./

    assert [
             %{
               "severity" => "error",
               "code" => "UNKNOWN_FIELD",
               "path" => "actions/pray.comand"
             } =
               d
           ] =
             JSON.decode!(File.read!(json))

    assert {d["rel"], d["line"], d["column"]} == {"actions/pray.json", 33, nil}
    assert line == "error: actions/pray.json:33 #{d["words"]}\n"
    refute File.exists?(out)
    assert_raise Mix.Error, ~r/usage/, fn -> Mix.Tasks.Loka.Compile.run([dir, out, "--json"]) end
  end

  # Break: the in-Book editor cannot tell which `~` line a key is (several hold the same `~`), or
  # one key's line is another's: each placeholder key maps to the one line that wrote it.
  test "--placeholders maps each `~` key to its own line", %{tmp_dir: tmp} do
    dir = Loka.ContentSource.copy("cartridges/scene_sampler")
    scene = "npc: bram\n* ~\nbram: Asked.\n- Yes\n  * ~\n- No\n  bram: ~\n"
    File.write!(Path.join(dir, "scenes/still_to_write.scene"), scene)
    File.write!(Path.join(dir, "scenes/bell_rung.cut"), "Written.\n\n~\n---\n")

    File.write!(
      Path.join(dir, "scenes/bell_rung.json"),
      ~s({"on": {"story_point": "lantern_resolved", "outcome": "carry"}, "control": "modal"})
    )

    # an inline `~` in a room file, over lines (its words' line); its lowered key leaves text.json
    room = Path.join(dir, "rooms/village_green.json")

    File.write!(
      room,
      String.replace(
        File.read!(room),
        ~s("room.village_green.description"),
        ~s({\n    "prose": "~"\n  })
      )
    )

    text = Path.join(dir, "text.json")
    bytes = String.replace(File.read!(text), ~r/^  "room.village_green.description".*\n/m, "")
    File.write!(text, String.replace(bytes, ~r/^{/, "{\n  \"room.unwritten\": \"~\","))

    {out, json, held} =
      {Path.join(tmp, "a.json"), Path.join(tmp, "d.json"), Path.join(tmp, "h.json")}

    ExUnit.CaptureIO.capture_io(:stderr, fn ->
      Mix.Tasks.Loka.Compile.run([
        dir,
        out,
        "--allow-placeholders",
        "--json",
        json,
        "--placeholders",
        held
      ])
    end)

    lines = JSON.decode!(File.read!(held))
    assert lines["room.unwritten"] == "text.json:2"

    assert lines |> Map.values() |> Enum.sort() ==
             ~w(rooms/village_green.json:4 scenes/bell_rung.cut:3 scenes/still_to_write.scene:2
                scenes/still_to_write.scene:5 scenes/still_to_write.scene:7 text.json:2)
  end

  # Break: a line that begins `~` and has words after it ships as prose with nobody told (a stray
  # tilde reaching a release), a line that trims to `~` alone counted as prose instead of a
  # placeholder, a `~` inside a line rather than at its head warned, or the warning refused the
  # artifact. The words are the writer's: they ship, and one warning names their file and line.
  test "mix loka.compile warns on a tilde at the head of a written line, without refusing",
       %{tmp_dir: tmp} do
    dir = Loka.ContentSource.copy("cartridges/speech_sampler")

    edit = fn rel, change ->
      path = Path.join(dir, rel)
      File.write!(path, JSON.encode!(change.(JSON.decode!(File.read!(path)))))
    end

    edit.("text.json", &Map.put(&1, "dialogue.elder_ward.thank", "~See the quarry"))
    edit.("text.json", &Map.put(&1, "dialogue.elder_ward.ask", "the ~ is mid-line, no warning"))
    out = Path.join(tmp, "done.json")

    said =
      ExUnit.CaptureIO.capture_io(:stderr, fn ->
        assert Mix.Tasks.Loka.Compile.run([dir, out]) == :ok
      end)

    # Named, and only the head tilde: the mid-line `~` is prose like any other.
    assert said ==
             "warning: text.json:1 A line starts with `~` and has words after it, so they " <>
               "ship as written. Remove the `~` if you meant prose, or leave the line as a bare " <>
               "`~` if it is still to write.\n"

    assert JSON.decode!(File.read!(out))["cartridge"]["text"]["dialogue.elder_ward.thank"] ==
             "~See the quarry"

    # The warning is the compile's, not a refusal: the same build reports it with --json.
    json = Path.join(tmp, "d.json")

    ExUnit.CaptureIO.capture_io(:stderr, fn ->
      Mix.Tasks.Loka.Compile.run([dir, out, "--json", json])
    end)

    assert [
             %{
               "severity" => "warning",
               "code" => "PLACEHOLDER_TILDE",
               "path" => path
             }
           ] = JSON.decode!(File.read!(json))

    # `text[...]`, the form `Source.at/2` gives a key with dots in it (as placeholder_text does).
    assert path == ~s(text["dialogue.elder_ward.thank"])
  end

  # Break: --json writes a diagnostic twice that its printed line shows once, or a non-UTF-8 byte
  # in a path makes JSON.encode! raise, so the preview loses every diagnostic of that build.
  test "explained_entries are unique and encode with a non-UTF-8 path", %{tmp_dir: tmp} do
    d = %{"severity" => "error", "code" => "UNKNOWN_FIELD", "path" => <<"rooms.", 0xFF>>}
    d = Map.put(d, "data", %{"field" => "x"})
    assert [e] = Loka.Content.explained_entries([d, d], tmp)
    assert JSON.encode!(e) =~ "rooms."
  end
end

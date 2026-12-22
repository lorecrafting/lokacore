# size: allow 610, one catalog walked row by row; each row is its own small test
defmodule Loka.ContentExplainTest do
  # What an author reads from a refused compile (loka-vduxr A1, A9). Expected fragments are
  # hand-written; wording around them may move.
  use ExUnit.Case, async: true

  alias Loka.Content
  alias Loka.Content.Explain

  @moduletag :tmp_dir

  @caps %{"containment" => 1, "fact" => 1, "knowledge" => 1, "movement" => 1, "dialogue" => 1}
  @prose ~s({"prose": "~"})
  @room """
  {
    "description": #{@prose},
    "exits": {},
    "name": #{@prose}
  }
  """

  defp manifest(caps) do
    JSON.encode!(%{
      "api_version" => "loka/v3",
      "entry" => "start",
      "id" => "c",
      "version" => "0.0.1",
      "title" => "~",
      "supported_profiles" => ["offline_private"],
      "requires" => %{
        "capabilities" => caps,
        "client_features" => [],
        "content_schema" => 1,
        "kernel_api" => %{"at_least" => "1.0", "below" => "2.0"},
        "rule_ir" => 1
      }
    })
  end

  # A two-room cartridge with bram and a trowel lying in the boathouse; `files` go over it, and
  # nil removes one. Returns the printed lines of whatever the compiler said.
  defp said(dir, files) do
    base = %{
      "cartridge.json" => manifest(@caps),
      "layout.json" =>
        ~s([{"room":"boathouse","x":0,"y":0,"z":0},{"room":"start","x":1,"y":0,"z":0}]),
      "rooms/boathouse.json" => @room,
      "rooms/start.json" => @room,
      "npcs/bram.json" =>
        ~s({"description":#{@prose},"keywords":["bram"],"name":#{@prose},"room":"boathouse","room_line":#{@prose}}),
      "items/trowel.json" =>
        ~s({"description":#{@prose},"keywords":["trowel"],"location":{"in":"room","room":"boathouse"},"name":#{@prose},"room_line":#{@prose}})
    }

    for {rel, body} <- Map.merge(base, files), body != nil do
      File.mkdir_p!(Path.dirname(Path.join(dir, rel)))
      File.write!(Path.join(dir, rel), body)
    end

    diags =
      case Content.compile(dir) do
        {:error, diags} -> diags
        {:ok, _, warnings} -> warnings
      end

    Content.explained(diags, dir)
  end

  defp line_at(lines, place) do
    Enum.find(lines, &String.contains?(&1, place)) ||
      flunk("nothing at #{place}:\n#{Enum.join(lines, "\n")}")
  end

  # Break: an unknown field keeps only its path, or points at another line, or loses the names.
  test "an unknown field in a room names its line and the valid fields", %{tmp_dir: dir} do
    room =
      "{\n  \"description\": #{@prose},\n  \"exits\": {},\n  \"nmae\": 1,\n  \"name\": #{@prose}\n}\n"

    line = dir |> said(%{"rooms/boathouse.json" => room}) |> line_at("rooms/boathouse.json:4")
    assert line =~ "`nmae`"
    assert line =~ "Did you mean `name`?"
    assert line =~ "dark_description"
  end

  # Break: a wrong type stops saying which type the field takes.
  test "a wrong type names the expected type and the line", %{tmp_dir: dir} do
    npc =
      ~s({"description":#{@prose},\n"keywords":["bram"],\n"hp":"lots",\n"name":#{@prose},"room":"boathouse","room_line":#{@prose}})

    line = dir |> said(%{"npcs/bram.json" => npc}) |> line_at("npcs/bram.json:3")
    assert line =~ "`hp` must be an object"
  end

  # Break: a missing text key reads as a generic reference with no place to add it.
  test "a deleted text key says add it to text.json or change the name", %{tmp_dir: dir} do
    room = "{\n  \"description\": #{@prose},\n  \"exits\": {},\n  \"name\": \"gone.title\"\n}\n"
    line = dir |> said(%{"rooms/boathouse.json" => room}) |> line_at("rooms/boathouse.json:4")
    assert line =~ "`gone.title`"
    assert line =~ "text.json"
    assert line =~ "change the name"
  end

  # Break: a long-form reference prints as `c@0.0.1:room/well`, not as what the author wrote.
  test "an exit to a missing room names the room by its key", %{tmp_dir: dir} do
    room =
      "{\n  \"description\": #{@prose},\n  \"exits\": {\n    \"north\": {\"to\": \"well\"}\n  },\n  \"name\": #{@prose}\n}\n"

    line = dir |> said(%{"rooms/boathouse.json" => room}) |> line_at("rooms/boathouse.json:4")
    assert line =~ "the room `well`"
    refute line =~ "room/well"
  end

  # Break: a half-written file loses its position, or the scanner crashes on it.
  test "half-written JSON gets a line and column", %{tmp_dir: dir} do
    line =
      dir
      |> said(%{"rooms/boathouse.json" => "{\n  \"exits\": {\n"})
      |> line_at("rooms/boathouse.json:3:1")

    assert line =~ "not valid JSON"
  end

  # Break: `gives:` at an item the NPC does not hold compiles with no word, and the choice stays
  # hidden in play (dialogue/shared.ts availability).
  test "gives: says the NPC must hold the item", %{tmp_dir: dir} do
    scene = "npc: bram\n\nbram: hello\n- Take it\n  bram: here\n  gives: trowel\n"
    line = dir |> said(%{"scenes/hi.scene" => scene}) |> line_at("scenes/hi.scene:6")
    assert String.starts_with?(line, "warning: ")
    assert line =~ "`bram` holds `trowel`"
  end

  # Break: giving the item to its NPC still warns, so a correct scene is never silent.
  test "gives: an item the NPC holds is silent", %{tmp_dir: dir} do
    item =
      ~s({"description":#{@prose},"keywords":["trowel"],"location":{"in":"npc","npc":"bram"},"name":#{@prose},"room_line":#{@prose}})

    scene = "npc: bram\n\nbram: hello\n- Take it\n  bram: here\n  gives: trowel\n"
    lines = said(dir, %{"items/trowel.json" => item, "scenes/hi.scene" => scene})
    refute Enum.any?(lines, &String.contains?(&1, "scenes/hi.scene"))
  end

  # Break: a `gives:` without containment locked keeps the bare capability message.
  test "gives: says the cartridge must lock item_acquired's owner", %{tmp_dir: dir} do
    caps = Map.delete(@caps, "containment")
    scene = "npc: bram\n\nbram: hello\n- Take it\n  bram: here\n  gives: trowel\n"

    line =
      dir
      |> said(%{"cartridge.json" => manifest(caps), "scenes/hi.scene" => scene})
      |> line_at("`item_acquired`")

    assert line =~ "scenes/hi.scene:6"
    assert line =~ "containment"
  end

  # Break: a bad `.scene` line drops its reason, or an unknown `when:` behind it goes unreported.
  test "each bad scene line says why, and when: still reports behind them", %{tmp_dir: dir} do
    scene =
      "npc: thera\nwhen: never_defined\n\nthera: hello\nnarrator: rain falls\nbram: hi\n- Go\n  thera: bye\n- Go\n  thera: bye\n"

    npc =
      ~s({"description":#{@prose},"keywords":["thera"],"name":#{@prose},"room":"boathouse","room_line":#{@prose}})

    lines = said(dir, %{"npcs/thera.json" => npc, "scenes/hi.scene" => scene})

    assert line_at(lines, "scenes/hi.scene:5") =~
             "only `thera:` or a `with:` speaker may speak here (`npc: thera`)"

    assert line_at(lines, "scenes/hi.scene:6") =~
             "only `thera:` or a `with:` speaker may speak here (`npc: thera`)"

    assert line_at(lines, "scenes/hi.scene:9") =~ "repeats a choice"
    when_line = line_at(lines, "scenes/hi.scene:2")
    assert when_line =~ "fact `never_defined`"
    assert when_line =~ "facts.json"
  end

  # Break: a layout behind the room list loses the one command that repairs it.
  test "a layout older than the room list says to run the generator again", %{tmp_dir: dir} do
    lines = said(dir, %{"rooms/cellar.json" => @room})
    assert line_at(lines, "layout.json") =~ "bin/loka new layout"
  end

  # Break: the JSON scanner miscounts after a nested array or an escaped quote, so a later line
  # is wrong by the array's height.
  test "a line number survives arrays and escapes before it", %{tmp_dir: dir} do
    item =
      "{\n  \"description\": {\"prose\": \"a \\\"quoted\\\"\\n{ word\"},\n  \"keywords\": [\n    \"trowel\",\n    \"spade\"\n  ],\n  \"location\": {\"in\": \"room\", \"room\": \"boathouse\"},\n  \"name\": #{@prose},\n  \"oops\": 1,\n  \"room_line\": #{@prose}\n}\n"

    assert dir |> said(%{"items/trowel.json" => item}) |> line_at("items/trowel.json:9") =~
             "`oops`"
  end

  # Break: a code joins the protocol's enum with no words, and the first author to hit it crashes
  # the compile task instead of reading an error.
  test "every diagnostic code in the protocol has words", %{tmp_dir: dir} do
    codes =
      JSON.decode!(File.read!("protocol/cartridge.schema.json"))["$defs"]["DiagnosticCode"][
        "enum"
      ]

    assert length(codes) > 30

    for code <- codes do
      [line] =
        Explain.lines(
          [%{"severity" => "error", "code" => code, "path" => "rooms/a.name", "data" => %{}}],
          dir
        )

      assert line =~ ~r/^error: rooms\/a\.name: \S+ .*\.$/, line
    end
  end

  defp scene(dir, text, extra \\ %{}),
    do: said(dir, Map.merge(%{"scenes/hi.scene" => text}, extra))

  # Break: a scene with nothing said before its first choice prints a bare schema path, or loses
  # whose words are missing.
  test "a scene with no prompt says who must speak first, at npc:", %{tmp_dir: dir} do
    assert dir |> scene("npc: bram\n- Go\n  bram: ok\n") |> line_at("scenes/hi.scene:1") =~
             "bram says nothing"
  end

  # Break: `when:` or `needs:` on a number fact reads as the JSON mismatch (an `equals` the writer
  # never wrote), or the two point at each other's line, or the fact and its type go unnamed,
  # or a `sets:` line in a choice is told about `needs:`, or a dotted fact (`pouch.gold`) loses its type.
  test "when: and needs: on a number fact name the fact and its type", %{tmp_dir: dir} do
    facts =
      ~s({"facts":{"coins":{"version":1,"meaning":"m","scopes":["player"],"value_type":{"type":"int","default":0,"minimum":0,"maximum":9}},"pouch.gold":{"version":1,"meaning":"m","scopes":["player"],"value_type":{"type":"int","default":0}}}})

    lines =
      scene(
        dir,
        "npc: bram\nwhen: coins\nbram: hi\n- Go\n  needs: coins\n  sets: coins\n  bram: ok\n- Pay\n  needs: pouch_gold\n  bram: ok\n",
        %{
          "facts.json" => facts
        }
      )

    assert line_at(lines, "scenes/hi.scene:2") =~ ~r/`when:`.*`coins` is a number/
    assert line_at(lines, "scenes/hi.scene:5") =~ ~r/`needs:`.*`coins` is a number/
    refute line_at(lines, "scenes/hi.scene:6") =~ "`needs:`"
    assert line_at(lines, "scenes/hi.scene:9") =~ ~r/`needs:`.*`pouch_gold` is a number/
  end

  # Break: `needs:` on a per_subject fact compiles, and only the loader refuses it, with no file
  # line (FACT_SCOPE_UNSUPPORTED, cartridge.md#entity-and-pair-fact-declarations).
  test "needs: on a per_subject fact is refused at its line", %{tmp_dir: dir} do
    facts =
      ~s({"facts":{"met":{"version":1,"meaning":"m","scopes":["player"],"per_subject":true,"value_type":{"type":"bool","default":false}}}})

    lines =
      scene(dir, "npc: bram\nbram: hi\n- Go\n  needs: met\n  bram: ok\n", %{"facts.json" => facts})

    assert line_at(lines, "scenes/hi.scene:4") =~ "scope cannot be used here"
  end

  # Break: the line check reads fact_compare only, so these pass to the loader with no line.
  test "fact_at_least and time_since on a per_subject fact are refused at their line", %{
    tmp_dir: dir
  } do
    facts =
      ~s({"facts":{"met":{"version":1,"meaning":"m","scopes":["player"],"per_subject":true,"value_type":{"type":"int","default":0}}}})

    variant = &~s(\n{"description":#{@prose},"when":{"fact":"met","at_least":1,"op":"#{&1}"}})
    variants = Enum.map_join(~w(fact_at_least time_since), ",", variant)
    room = ~s({"description":#{@prose},"exits":{},"name":#{@prose},"variants":[#{variants}]})
    caps = manifest(Map.put(@caps, "description_variant", 1))

    lines =
      said(dir, %{"facts.json" => facts, "rooms/start.json" => room, "cartridge.json" => caps})

    assert line_at(lines, "rooms/start.json:2") =~ "scope cannot be used here"
    assert line_at(lines, "rooms/start.json:3") =~ "scope cannot be used here"
  end

  # Break: a file that cannot be read still lets the rest compile, so the writer also gets
  # errors only its missing contents caused (maud, in the broken file, holds the chest's key).
  test "half-written JSON stops the compile with only its own error" do
    dir = Loka.ContentSource.copy("cartridges/cellar_sampler")
    File.write!(Path.join(dir, "npcs/maud.json"), "{")
    assert {:error, [%{"code" => "INVALID_JSON", "path" => "npcs/maud"}]} = Content.compile(dir)
  end

  # Break: a refused `sets:` takes a step index, so the next one's fault cites the refused line.
  test "a fault after a refused sets names its own line", %{tmp_dir: dir} do
    lines = scene(dir, "npc: bram\nbram: hi\n- Go\n  sets: a b c\n  sets: gone\n  bram: ok\n")
    assert line_at(lines, "scenes/hi.scene:5") =~ "gone"
  end

  # Break: a resolve's bad quest points at the prompt, not the line that names it.
  test "a resolve's bad quest names its own line", %{tmp_dir: dir} do
    lines = scene(dir, "npc: bram\nbram: hi\n- Go\n  quest: resolve none\n  bram: ok\n")
    assert line_at(lines, "scenes/hi.scene:4") =~ "none"
  end

  # Break: an unordered Diku tier falls back to the generic schema words, which never say to sort.
  test "an unordered tier says to list rows highest first", %{tmp_dir: dir} do
    diag = %{
      "severity" => "error",
      "code" => "SCHEMA_VIOLATION",
      "path" => "cartridge.world.combat.tiers[1].at_percent",
      "data" => %{"error" => "invalid_value", "why" => "tiers_unordered"}
    }

    assert [line] = Explain.lines([diag], dir)
    assert line =~ "highest `at_percent` down"
  end

  # Break: a reference site that passes no target prints a hole where the name goes.
  test "a reference with no target prints no hole", %{tmp_dir: dir} do
    diag = %{
      "severity" => "error",
      "code" => "UNRESOLVED_REFERENCE",
      "path" => "a.b",
      "data" => %{}
    }

    assert [line] = Explain.lines([diag], dir)
    assert line =~ "names nothing"
    refute line =~ "?"
  end

  # Break: a warning at an earlier path comes first and a reader of the first line takes a broken build for a compiled one.
  test "errors print before warnings", %{tmp_dir: dir} do
    diag = %{"code" => "UNKNOWN_FIELD", "path" => "a.b", "data" => %{}}
    warning = Map.put(diag, "severity", "warning")
    error = Map.put(diag, "severity", "error")

    assert ["error: " <> _, "warning: " <> _] = Explain.lines([warning, error], dir)
  end

  # Break: a non-string reference crashes the printer and every diagnostic is lost.
  test "a reference that is not a string still prints", %{tmp_dir: dir} do
    data = %{"target" => %{"a" => 1}}

    diag = %{
      "severity" => "error",
      "code" => "UNRESOLVED_REFERENCE",
      "path" => "a.b",
      "data" => data
    }

    assert [line] = Explain.lines([diag], dir)
    assert line =~ ~s({"a":1})
  end

  # Break: a `gives:` above any choice is told to rename its item, then fails again on the same line.
  test "the speaker's name in gives above a choice says move it", %{tmp_dir: dir} do
    text = "npc: bram\nbram: hi\ngives: bram\n- Take it\nbram: here\n"
    assert dir |> scene(text) |> line_at("scenes/hi.scene:3") =~ "belongs under a choice"
  end

  # Break: a mistyped `gives:` is the commonest scene typo; its role path fell back to the npc line.
  test "a mistyped gives names its own line", %{tmp_dir: dir} do
    text = "npc: bram\nbram: hi\n- Take it\nbram: here\ngives: tronel\n"
    assert dir |> scene(text) |> line_at("scenes/hi.scene:5") =~ "tronel"
  end

  # Break: a part written over several lines reports its last line, not where it starts.
  test "a multi-line part reports the line it starts on" do
    text = "npc: bram\nbram: one\nbram: two\nbram: three\n"
    assert [{"hi", found}] = Loka.Content.SceneLines.lines(text, "hi")
    assert {["prompt"], 2} in found
  end

  # Break: a `needs:` naming no fact, also once wrapped under `all`, points anywhere but its line.
  test "an unknown needs fact names its own line", %{tmp_dir: dir} do
    text = "npc: bram\nbram: hi\n- Go\n  needs: nope\n  once\n  bram: ok\n"
    assert dir |> scene(text) |> line_at("scenes/hi.scene:4") =~ "nope"
  end

  # Break: a missing `then` target reads as a missing text key, or points anywhere else.
  test "then to a missing dialogue says to add the scene", %{tmp_dir: dir} do
    text = "npc: bram\nbram: hi\n- Go\n  then: nope\n  bram: ok\n"
    assert dir |> scene(text) |> line_at("scenes/hi.scene:4") =~ "scenes/nope.scene"
  end

  # Break: a fault in a nested dialogue reports its made-up file, not the one being written.
  test "a fault in a nested choice names the real file and line", %{tmp_dir: dir} do
    text = "npc: bram\nbram: hi\n- Go\n  bram: ok\n  - In\n    bram: x\n    then: nope\n"
    lines = scene(dir, text)
    assert line_at(lines, "scenes/hi.scene:7") =~ "nope"
    refute Enum.any?(lines, &(&1 =~ "hi_go.scene"))
  end

  # Break: the item role overwrites the npc role, so a real npc is reported as missing.
  test "gives naming the speaker says so and keeps the npc", %{tmp_dir: dir} do
    text = "npc: bram\nbram: hi\n- Take it\nbram: here\ngives: bram\n"
    lines = scene(dir, text)
    assert line_at(lines, "scenes/hi.scene:5") =~ "named like its speaker"
    refute Enum.any?(lines, &(&1 =~ "the npc `bram`"))
  end

  # Break: a bad line is judged against the finished dialogue, so a line above `npc:` blames speech.
  test "speech above npc: says to name the speaker first", %{tmp_dir: dir} do
    text = "bram: hi\nnpc: bram\nbram: hello\n- Take it\nbram: here\n"
    assert dir |> scene(text) |> line_at("scenes/hi.scene:1") =~ "before the speaker is named"
  end

  # Break: lines under a duplicate choice fall to the prompt and earn a false `gives:` error.
  test "what follows a repeated choice stays quiet", %{tmp_dir: dir} do
    text = "npc: bram\nbram: hi\n- Take it\nbram: here\n- Take it\nbram: again\ngives: trowel\n"
    lines = scene(dir, text)
    assert line_at(lines, "scenes/hi.scene:5") =~ "repeats a choice"
    refute Enum.any?(lines, &(&1 =~ "belongs under a choice"))
  end

  # Break: a reference a verb lowered to points at the wrong line (every `sets:` at the first).
  test "a verb's bad reference names its own line", %{tmp_dir: dir} do
    text =
      "npc: bram\nwith: nobody\nbram: hi\n- Go\n  sets: gone\n  sets: lost\n  quest: accept none\n  bram: ok\n"

    lines = scene(dir, text)
    assert line_at(lines, "scenes/hi.scene:2") =~ "nobody"
    assert line_at(lines, "scenes/hi.scene:5") =~ "gone"
    assert line_at(lines, "scenes/hi.scene:6") =~ "lost"
    assert line_at(lines, "scenes/hi.scene:7") =~ "none"
  end

  # Break: one typo also prints "required" errors for parts `.scene` syntax never names.
  test "a refused line earns no missing-part errors", %{tmp_dir: dir} do
    text = "npc: bram\nbrm: hi\n- Take it\nbram: here\n"
    lines = scene(dir, text)
    assert line_at(lines, "scenes/hi.scene:2") =~ "only `bram:`"
    refute Enum.any?(lines, &(&1 =~ "is required"))
  end

  # Break: a field of the JSON half is blamed on the scene, which does not contain it.
  test "an error in a scene's JSON half names the JSON file", %{tmp_dir: dir} do
    text = "npc: bram\nbram: hi\n- Take it\nbram: here\n"
    lines = scene(dir, text, %{"dialogues/hi.json" => ~s({\n  "oops": 1\n}\n)})
    assert line_at(lines, "dialogues/hi.json:2") =~ "`oops`"
  end

  # Break: every layout violation tells the author to regenerate a hand-placed file.
  test "a layout of the wrong type is not told to regenerate", %{tmp_dir: dir} do
    assert dir |> said(%{"layout.json" => "{}"}) |> line_at("layout.json:1") =~
             "This file must be an array"
  end

  # Break: the printed name is cut at a dot or loses its array.
  test "a field is named whole", %{tmp_dir: dir} do
    for {path, name} <- [
          {~s(text["a.b"]), "`a.b`"},
          {"keywords[0]", "`keywords[0]`"},
          {~s(text["x"][0]), "`[0]`"}
        ] do
      diag = %{"severity" => "error", "code" => "SCHEMA_VIOLATION", "path" => path}

      assert [line] = Explain.lines([Map.put(diag, "data", %{"error" => "not_in_enum"})], dir)
      assert line =~ name
    end
  end

  # Break: a stray file is called a bad field, though it holds no field to fix.
  test "a file in an unknown folder is called a file", %{tmp_dir: dir} do
    assert dir |> said(%{"notes/todo.json" => "{}"}) |> line_at("notes/todo.json:1") =~
             "no folder"
  end

  # Break: a stray file whose name needs quoting in the path reads as an unknown field.
  test "a stray file with an unusual name is still called a file", %{tmp_dir: dir} do
    lines = said(dir, %{"notes/Todo.json" => "{}", "notes/hi.scene" => "npc: bram\n"})
    assert line_at(lines, "notes/Todo.json:1") =~ "no folder"
    assert line_at(lines, "notes/hi.scene:1") =~ "no folder"
  end

  # Break: the holder check reads a bundled dialogue's location as a file name and the compile crashes.
  test "a dialogue in an area bundle may receive without a scene's warning", %{tmp_dir: dir} do
    bundle =
      JSON.encode!(%{
        "dialogues" => %{
          "hi" => %{
            "npc" => "bram",
            "keyword" => "hi",
            "prompt" => %{"prose" => "~"},
            "roles" => %{
              "bram" => %{"role" => "npc", "npc" => "bram"},
              "t" => %{"role" => "item", "item" => "trowel"}
            },
            "choices" => %{
              "c" => %{
                "label" => %{"prose" => "~"},
                "narration" => %{"prose" => "~"},
                "receive" => %{"item" => "t", "from" => "bram"}
              }
            }
          }
        }
      })

    refute dir |> said(%{"areas/a.json" => bundle}) |> Enum.join() =~ "hands over nothing"
  end

  # Break: the guess fires at the threshold, so a far name reads as a typo (jaro is exactly 0.75).
  test "a field only near a valid name gets no guess", %{tmp_dir: dir} do
    data = %{"valid" => "abxxxxxx"}
    diag = %{"severity" => "error", "code" => "UNKNOWN_FIELD", "path" => "a.ab", "data" => data}
    [line] = Explain.lines([diag], dir)
    refute line =~ "Did you mean"
    assert line =~ "Valid here: abxxxxxx."
  end

  # Break: array elements are counted from the wrong index, so the fault loses its line.
  test "a bad array element names its own line", %{tmp_dir: dir} do
    item =
      ~s({\n  "description": #{@prose},\n  "keywords": [\n    "a",\n    1\n  ],\n  "location": {"in": "room", "room": "boathouse"},\n  "name": #{@prose}\n}\n)

    assert dir |> said(%{"items/trowel.json" => item}) |> line_at("items/trowel.json:5") =~
             "keywords"
  end

  # Break: a fault on the whole scene points past its first line.
  test "a fault on the whole scene names line 1", %{tmp_dir: dir} do
    assert dir
           |> said(%{"scenes/hi.scene" => "npc: bram\n\nbram: hello\n"})
           |> line_at("scenes/hi.scene:1")
  end

  # Break: digits fall out of a choice's key, so two different choices read as a repeat.
  test "choices that differ by a digit are not repeats", %{tmp_dir: dir} do
    scene = "npc: bram\n\nbram: hello\n- Take 2\n  bram: ok\n- Take 3\n  bram: ok\n"
    refute dir |> said(%{"scenes/hi.scene" => scene}) |> Enum.join() =~ "repeats"
  end

  # Break: a file gone since the compile crashes the task, and every diagnostic is lost.
  test "a source file that cannot be read loses only its line", %{tmp_dir: dir} do
    File.write!(Path.join(dir, "a.json"), "{}")
    File.chmod!(Path.join(dir, "a.json"), 0)
    diag = %{"severity" => "error", "code" => "UNKNOWN_FIELD", "path" => "a.x", "data" => %{}}

    assert [line] = Explain.lines([diag], dir)
    assert line =~ "`x`"
    File.chmod!(Path.join(dir, "a.json"), 0o644)
  end

  # Break: IO.puts raises on the byte and every diagnostic is lost.
  test "a Latin-1 byte in a scene says so, on either kind of line, and prints", %{tmp_dir: dir} do
    lines =
      said(dir, %{"scenes/s.scene" => "npc: bram\nbram: caf\xE9\n- Ask\nthera: caf\xE9\n"})

    assert Enum.all?(lines, &String.valid?/1)
    assert line_at(lines, "scenes/s.scene:2") =~ "UTF-8"
    assert line_at(lines, "scenes/s.scene:4") =~ "UTF-8"
  end

  # Break: a byte reaching the sentences another way crashes the printer.
  test "a line is printable whatever the data holds", %{tmp_dir: dir} do
    diag = %{"code" => "DUPLICATE_KEY", "severity" => "error", "path" => "a.b\xE9", "data" => %{}}
    assert [line] = Explain.lines([diag], dir)
    assert String.valid?(line)
  end

  # Break: lines under a refused choice wait for later compiles.
  test "lines after a repeated choice report in one compile", %{tmp_dir: dir} do
    scene = "npc: bram\nbram: hi\n- Ask\nbram: yes\n- Ask\nnarrator: rain\nthera: hi\n"
    lines = said(dir, %{"scenes/s.scene" => scene})
    for n <- 5..7, do: assert(line_at(lines, "scenes/s.scene:#{n}"))
  end

  # Break: the refused line's unset part stops the pass before references resolve (A9).
  test "an unknown fact reports beside a refused reply, or a refused only choice", %{tmp_dir: dir} do
    for body <- ["- Ask\nthera: yes\n", "- !!!\n"] do
      scene = "npc: bram\nwhen: never_defined\nbram: hi\n" <> body
      lines = said(dir, %{"scenes/s.scene" => scene})
      assert line_at(lines, "never_defined")
      refute Enum.any?(lines, &(&1 =~ "needs at least one"))
    end
  end

  # Break: the hint names no shape, or no allowed value, so the author must go looking.
  test "a wrong exit names its fields and a wrong enum its values", %{tmp_dir: dir} do
    room = ~s({"description":#{@prose},"exits":{"north":"well"},"name":#{@prose}})
    assert line_at(said(dir, %{"rooms/start.json" => room}), "`north`") =~ ~r/fields: .*\bto\b/

    band = %{"at_percent" => 0, "key" => "x", "tone" => "lockd"}
    worlded = manifest(@caps) |> JSON.decode!() |> Map.put("world", %{"bands" => [band]})
    lines = said(dir, %{"cartridge.json" => JSON.encode!(worlded)})
    assert line_at(lines, "`tone`") =~ "one of: normal, warning, danger"
  end

  # Break: duplicates get the rerun hint, and rerunning changes nothing.
  test "rooms on one spot are named, without the rerun hint", %{tmp_dir: dir} do
    layout = ~s([{"room":"boathouse","x":1,"y":2,"z":0},{"room":"start","x":1,"y":2,"z":0}])
    assert [line | _] = said(dir, %{"layout.json" => layout}) |> Enum.filter(&(&1 =~ "layout"))
    assert line =~ "`boathouse`, `start`"
    assert line =~ "x 1, y 2, z 0"
    refute line =~ "bin/loka new layout"
  end

  # Break: one fault reads as two when two diagnostics word the same.
  test "identical lines print once", %{tmp_dir: dir} do
    d = %{"code" => "DUPLICATE_KEY", "severity" => "error", "path" => "x.y", "data" => %{}}
    assert length(Explain.lines([d, d], dir)) == 1
  end

  # Break: a file named outside the key pattern gets words about its fields, not its name.
  test "a file with a bad name is told to rename", %{tmp_dir: dir} do
    assert said(dir, %{"rooms/bad name.json" => @room}) |> line_at("bad name") =~ "Rename it"
  end

  # Break: "add a marker" leaves the author guessing at the syntax.
  test "a missing touch link gives the syntax", %{tmp_dir: dir} do
    d = %{"code" => "TOUCH_LINK_MISSING", "severity" => "error", "path" => "x.y", "data" => %{}}
    assert [line] = Explain.lines([d], dir)
    assert line =~ "`[words](key)`"
  end
end

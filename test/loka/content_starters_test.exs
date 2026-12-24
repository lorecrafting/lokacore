# size: allow 745, one case per starter kind and refusal; the area and bundle placement, companion, provider start and key order and shape cases join them, and a bundle's merged patches
defmodule Loka.ContentStartersTest do
  use ExUnit.Case, async: true
  @moduletag :tmp_dir
  alias Loka.Content.Starters

  @schema_kinds "schemas/source/*.schema.json"
                |> Path.wildcard()
                |> Enum.map(&Path.basename(&1, ".schema.json"))
                # outline.json holds the Story map's beats, author notes rather than a content kind
                |> Kernel.--(~w(defs outline))
                # The JSON `scenes/` starter is `cutscene`, so `scene` can name the `.scene` format.
                |> Enum.map(&if(&1 == "scenes", do: "cutscene", else: &1))
  @guide File.read!("docs/guides/writing-the-game.md")

  # Breaks: a source kind the owner cannot start from the tools, one the guide's coverage table
  # leaves out (a new schema file lands without either), or one the editor's palette does not offer
  # or names wrongly (`New room` once sent `room`, which no starter has: loka-wfrgk.60).
  test "every source schema kind has a starter, a coverage row and a palette New" do
    assert @schema_kinds -- Starters.kinds() == []
    offered = "kernel/ts/play/new.json" |> File.read!() |> Jason.decode!()
    assert Enum.sort(offered) == Starters.kinds() -- ["cartridge"]
    for kind <- @schema_kinds, do: assert(@guide =~ "\n| `#{kind}` |", "no coverage row: #{kind}")
  end

  # Breaks: a starter missing a field or capability the compiler requires, or two starters
  # sharing a key (the service's entitlement once took the action's fact, which made it reserved);
  # a new world's entry room off the map (no cell to drop on), or its row refused (no knowledge).
  test "a new cartridge with one starter of every kind compiles", %{tmp_dir: tmp} do
    dir = Path.join(tmp, "mine")
    assert {:ok, _} = Starters.write(dir, "cartridge", dir)
    assert read(dir, "layout.json") == [%{"room" => "start", "x" => 0, "y" => 0, "z" => 0}]
    assert {:ok, _, _} = Loka.Content.compile(dir)
    first = ~w(items npcs resources facts quests)
    rest = (Starters.kinds() -- first) -- ~w(cartridge layout)

    for kind <- first ++ rest ++ ["layout"],
        do: assert({:ok, _} = Starters.write(dir, kind, my(kind)), kind)

    # and with no warning: a bare `~` room line asks for no touch link yet, so a new item or NPC
    # is not flagged before a word is written (loka-wfrgk.122)
    assert {:ok, _, []} = Loka.Content.compile(dir)
  end

  # Breaks: a dependent starter writing a dangling reference, a bad key or an unknown kind
  # reaching the file system instead of one line naming the fix.
  test "a starter refuses a missing prerequisite, a bad name and an unknown kind", %{tmp_dir: tmp} do
    assert {:error, "a name is lowercase" <> _} = Starters.write(tmp, "cartridge", tmp)
    dir = Path.join(tmp, "mine")
    assert {:ok, _} = Starters.write(dir, "cartridge", dir)

    assert Starters.write(dir, "quests", "q") ==
             {:error, "no items yet: bin/loka new items <name> first"}

    assert {:error, "a name is lowercase" <> _} = Starters.write(dir, "items", "Bad-Name")

    assert {:error, "unknown kind \"shop\"; one of: actions" <> _} =
             Starters.write(dir, "shop", "x")

    assert {:error, _} = Starters.write(dir, "cartridge", dir)
    assert Path.wildcard(Path.join(dir, "**/*.json")) |> length() == 3
    assert {:error, "no cartridge.json in " <> _} = Starters.write(tmp, "rooms", "r")
    assert {:ok, _} = Starters.write(dir, "text", "a.b")
  end

  # Breaks: a starter re-sorting the keys of a file it adds to; the editor writes insertion
  # order, so every file a starter touched churned whole (loka-wfrgk.68).
  test "a starter keeps a file's own key order and adds after it", %{tmp_dir: tmp} do
    dir = cartridge(tmp)

    fact =
      ~s({"version": 1, "scopes": ["player"], "value_type": {"type": "bool", "default": false}})

    File.write!(Path.join(dir, "facts.json"), ~s({"facts": {"zz": #{fact}}}))
    {:ok, _} = Starters.write(dir, "facts", "aa")

    assert File.read!(Path.join(dir, "facts.json")) =~ """
           {
             "facts": {
               "zz": {
                 "version": 1,
                 "scopes": [
                   "player"
                 ],
                 "value_type": {
                   "type": "bool",
                   "default": false
                 }
               },
               "aa": {
           """
  end

  # Break: a value whose shape differs from the file's (an object where the file has a list) is
  # walked as the old list, which crashes or writes the object as a list.
  test "a value of another shape than the file's is written as given", %{tmp_dir: tmp} do
    path = Path.join(tmp, "f.json")
    File.write!(path, ~s({"a": [1]}))
    value = %{"a" => %{"b" => 1}}
    assert JSON.decode!(Loka.Content.Starters.Parts.pretty_over(value, path)) == value
  end

  # Breaks: the service's provider seeded with a fixed 10 the resource's maximum refuses
  # (RESOURCE_SPEC_INVALID, resources.ex:109-116) instead of the resource's own start.
  test "a service's provider starts with the currency's own start", %{tmp_dir: tmp} do
    dir = cartridge(tmp)
    for k <- ~w(npcs resources), do: {:ok, _} = Starters.write(dir, k, "my_#{k}")

    edit(
      dir,
      "resources.json",
      &put_in(&1, ~w(resources my_resources), %{
        "minimum" => 0,
        "maximum" => 5,
        "start" => 3,
        "gain" => 0
      })
    )

    {:ok, _} = Starters.write(dir, "services", "s")
    assert read(dir, "npcs/my_npcs.json")["resource_starts"] == %{"my_resources" => 3}
    assert {:ok, _, _} = Loka.Content.compile(dir)
  end

  # Breaks: a second service on the same npc replacing its first (list merge as replace); the
  # layout starter flattening a hand-placed room back to x = its index.
  test "a starter keeps what the author placed before it", %{tmp_dir: tmp} do
    dir = Path.join(tmp, "mine")
    {:ok, _} = Starters.write(dir, "cartridge", dir)
    for k <- ~w(npcs resources services), do: {:ok, _} = Starters.write(dir, k, "my_#{k}")
    {:ok, _} = Starters.write(dir, "services", "other")
    assert read(dir, "npcs/my_npcs.json")["services"] == ["my_services", "other"]
    {:ok, _} = Starters.write(dir, "layout", "layout")
    edit(dir, "layout.json", fn _ -> [%{"room" => "start", "x" => 5, "y" => 2, "z" => 0}] end)
    {:ok, _} = Starters.write(dir, "rooms", "yard")
    {:ok, _} = Starters.write(dir, "layout", "x")
    rows = read(dir, "layout.json")

    assert Enum.find(rows, &(&1["room"] == "start")) == %{
             "room" => "start",
             "x" => 5,
             "y" => 2,
             "z" => 0
           }

    assert Enum.find(rows, &(&1["room"] == "yard"))["x"] == 6
  end

  # Break: rerunning `bin/loka new` resets hand-written prose to `~` at exit 0.
  test "a rerun refuses over written prose and is a no-op over an untouched starter", %{
    tmp_dir: tmp
  } do
    dir = Path.join(tmp, "mine")
    {:ok, _} = Starters.write(dir, "cartridge", dir)
    {:ok, _} = Starters.write(dir, "text", "hello")
    {:ok, _} = Starters.write(dir, "rooms", "yard")
    untouched = File.read!(Path.join(dir, "rooms/yard.json"))
    assert {:ok, _} = Starters.write(dir, "rooms", "yard")
    assert File.read!(Path.join(dir, "rooms/yard.json")) == untouched

    edit(dir, "text.json", &Map.put(&1, "hello", "Handwritten"))
    edit(dir, "rooms/yard.json", &Map.put(&1, "description", %{"prose" => "Handwritten"}))
    assert {:error, "text.json: hello already has" <> _} = Starters.write(dir, "text", "hello")
    assert {:error, "rooms/yard.json: description" <> _} = Starters.write(dir, "rooms", "yard")
    assert read(dir, "text.json")["hello"] == "Handwritten"
    assert read(dir, "rooms/yard.json")["description"] == %{"prose" => "Handwritten"}
  end

  # Break: a rerun passes the list pair and replaces written steps with `~`, at exit 0.
  test "a rerun refuses over a written list of steps, writing nothing", %{tmp_dir: tmp} do
    dir = Path.join(tmp, "mine")
    {:ok, _} = Starters.write(dir, "cartridge", dir)
    {:ok, _} = Starters.write(dir, "items", "lamp")
    {:ok, _} = Starters.write(dir, "quests", "errand")
    written = [%{"type" => "narrate", "text" => "Handwritten"}]

    {:ok, _} = Starters.write(dir, "reactions", "mine")
    edit(dir, "reactions/mine.json", &Map.put(&1, "steps", written))

    assert {:error, "reactions/mine.json: steps already has" <> _} =
             Starters.write(dir, "reactions", "mine")

    assert read(dir, "reactions/mine.json")["steps"] == written
  end

  # Break: a population replaces home's east exit, leaving a written room unreachable; a second
  # population resets the written combat lines and breaks the compile. A refusal writes no file.
  test "a population refuses a taken east exit and a second population, writing nothing", %{
    tmp_dir: tmp
  } do
    dir = Path.join(tmp, "mine")
    {:ok, _} = Starters.write(dir, "cartridge", dir)
    [home] = Path.wildcard(Path.join(dir, "rooms/*.json"))
    room = "rooms/" <> Path.basename(home)
    written = File.read!(home)
    edit(dir, room, &put_in(&1, ["exits"], %{"east" => %{"to" => "well"}}))
    before = snapshot(dir)
    assert {:error, message} = Starters.write(dir, "populations", "wolves")
    assert message =~ "#{room}: exits east"
    assert snapshot(dir) == before

    File.write!(home, written)
    {:ok, _} = Starters.write(dir, "populations", "wolves")
    edit(dir, "text.json", &Map.put(&1, "combat.player_hits", "Handwritten"))
    before = snapshot(dir)
    assert {:error, _} = Starters.write(dir, "populations", "bears")
    assert snapshot(dir) == before
  end

  # Break: a broken file a starter reads prints a stack trace instead of one line, and leaves the
  # files it wrote before reaching the broken one.
  test "a broken file refuses in one line, writing nothing", %{tmp_dir: tmp} do
    dir = Path.join(tmp, "mine")
    {:ok, _} = Starters.write(dir, "cartridge", dir)
    File.write!(Path.join(dir, "text.json"), "{")
    before = snapshot(dir)
    assert {:error, message} = Starters.write(dir, "text", "hello")
    assert message =~ "text.json is not valid JSON"
    assert snapshot(dir) == before
  end

  # Breaks: look refused for a missing capability, an exit written one way, an NPC in the
  # alphabetically first room; a grow's layout row without the knowledge@1 it needs (compile
  # refuses). Literal answers from the real headless client.
  test "a fresh cartridge, a joined room and an NPC play headless", %{tmp_dir: tmp} do
    dir = cartridge(tmp)
    edit(dir, "cartridge.json", &elem(pop_in(&1, ~w(requires capabilities knowledge)), 1))
    {:ok, _} = Starters.write(dir, "rooms", "grove", {"start", "east"})
    {:ok, _} = Starters.write(dir, "npcs", "thera")
    assert read(dir, "npcs/thera.json")["room"] == "start"
    assert {:ok, bytes, _} = Loka.Content.compile(dir)
    art = Path.join(tmp, "art.json")
    script = Path.join(tmp, "script")
    File.write!(art, bytes)
    File.write!(script, "look\nlook thera\neast\nlook thera\nwest\nlook thera\n")
    {out, 0} = System.cmd("node", ["kernel/ts/play/main.ts", art, script], stderr_to_stdout: true)
    played = out |> String.split("\n") |> Enum.reject(&(&1 =~ ~r/^(hp |\[|transcript:)/))

    assert played == [
             # opening: name, description, the NPC's room line
             "~",
             "~",
             "~",
             "Exits: east",
             "> look",
             "~",
             "~",
             "~",
             "Exits: east",
             "> look thera",
             "~",
             "> east",
             "You arrive from the west.",
             "~",
             "~",
             "Exits: west",
             "> look thera",
             "You don't see that here.",
             "> west",
             "You arrive from the east.",
             # a revisited room drops its description
             "~",
             "~",
             "Exits: east",
             "> look thera",
             "~",
             ""
           ]
  end

  # Breaks: the compile's DUPLICATE_DEFINITION on a shared scene quest or topic fact, or the
  # layout missing the new room of a second rooms, areas or transports.
  test "a second starter of a kind under a new name compiles", %{tmp_dir: tmp} do
    for kind <- ~w(cutscene topics rooms areas transports spell) do
      dir = cartridge(Path.join(tmp, kind))
      for k <- ~w(items npcs resources layout), do: {:ok, _} = Starters.write(dir, k, "my_#{k}")
      {:ok, _} = Starters.write(dir, kind, "one")
      {:ok, _} = Starters.write(dir, kind, "two")
      assert {:ok, _, _} = Loka.Content.compile(dir), kind
    end
  end

  # Breaks: a rerun reformatting a file it does not change (a watcher reloads, the diff is noise),
  # or a template that is not idempotent.
  test "a rerun of every kind changes no file", %{tmp_dir: tmp} do
    dir = cartridge(tmp)

    order =
      ~w(items npcs resources facts quests) ++
        (Starters.kinds() -- ~w(cartridge items npcs resources facts quests layout)) ++ ["layout"]

    for kind <- order, do: {:ok, _} = Starters.write(dir, kind, my(kind))
    {:ok, _} = Starters.write(dir, "rooms", "yard", {"start", "up"})
    edit(dir, "cartridge.json", & &1)
    before = snapshot(dir)
    for kind <- order, do: assert({:ok, []} = Starters.write(dir, kind, my(kind)), kind)
    assert {:ok, []} = Starters.write(dir, "rooms", "yard", {"start", "up"})
    assert snapshot(dir) == before
  end

  # Breaks: a New outline the Story list refuses (readOutline wants outline.schema.json: an
  # object of parts, each with a beats list), or one that lands in a folder.
  test "a new outline is one part with no beats at the root", %{tmp_dir: tmp} do
    dir = cartridge(tmp)
    assert {:ok, _} = Starters.write(dir, "outline", "story")

    assert File.read!(Path.join(dir, "outline.json")) |> Jason.decode!() == %{
             "parts" => [%{"beats" => []}]
           }
  end

  # Breaks: a starter reporting success on a cartridge the compile then refuses (a duplicate room,
  # a derived key or text path over its limit), or a stack trace from a bad layout.
  test "a room in another file, a long name and a bad layout are refused", %{tmp_dir: tmp} do
    dir = cartridge(tmp)
    assert {:error, "a room start" <> _} = Starters.write(dir, "areas", "start")
    bundle(dir, "marsh")
    assert {:error, "a room marsh" <> _} = Starters.write(dir, "rooms", "marsh")

    for kind <- ~w(items npcs resources facts quests),
        do: {:ok, _} = Starters.write(dir, kind, "x")

    assert {:error, "a name is lowercase letters, digits and _, 64 at most" <> _} =
             Starters.write(dir, "text", String.duplicate("a", 65))

    for kind <- ~w(cutscene topics actions services transports populations rooms items) do
      assert {:error, "a name" <> _} =
               Starters.write(dir, kind, String.pad_trailing(kind, 33, "b"))

      assert {:ok, _} = Starters.write(dir, kind, String.pad_trailing(kind, 32, "b"))
    end

    assert {:ok, _, _} = Loka.Content.compile(dir)

    File.write!(Path.join(dir, "layout.json"), ~s([{"room":"start","y":0,"z":0}]))

    assert {:error, "layout.json: every row needs a number x, y and z: fix it first"} =
             Starters.write(dir, "text", "hello")
  end

  # Breaks: layout demanding a plain room file when every room is in a bundle.
  test "layout takes a cartridge whose rooms are all bundled", %{tmp_dir: tmp} do
    dir = cartridge(tmp)
    bundle(dir, "marsh")
    edit(dir, "cartridge.json", &Map.put(&1, "entry", "marsh"))
    for f <- ~w(rooms/start.json layout.json), do: File.rm!(Path.join(dir, f))
    assert {:ok, _} = Starters.write(dir, "layout", "x")
    assert ["marsh"] == for(r <- read(dir, "layout.json"), do: r["room"])
  end

  # Breaks: --from replacing a written exit, or joining a room that is not there, or
  # by a word that is no direction, with a dangling or one-way exit as the result.
  test "--from writes the opposite exit and refuses a bad join, writing nothing", %{tmp_dir: tmp} do
    dir = cartridge(tmp)
    {:ok, _} = Starters.write(dir, "rooms", "loft", {"start", "up"})
    assert read(dir, "rooms/start.json")["exits"] == %{"up" => %{"to" => "loft"}}
    assert read(dir, "rooms/loft.json")["exits"] == %{"down" => %{"to" => "start"}}
    before = snapshot(dir)

    assert {:error, "rooms/start.json: exits up to already has" <> _} =
             Starters.write(dir, "rooms", "attic", {"start", "up"})

    assert Starters.write(dir, "rooms", "x", {"start", "sideways"}) ==
             {:error,
              "--from: a direction is north, south, east, west, up or down (got sideways)"}

    assert Starters.write(dir, "rooms", "start", {"start", "east"}) ==
             {:error, "--from: a room cannot join itself"}

    assert Starters.write(dir, "rooms", "x", {"nowhere", "east"}) ==
             {:error, "--from: no rooms/nowhere.json"}

    outside = Path.join(tmp, "victim.json")
    File.write!(outside, "{}")

    assert {:error, "--from: a room is lowercase" <> _} =
             Starters.write(dir, "rooms", "x", {"../../victim", "east"})

    assert File.read!(outside) == "{}"
    assert snapshot(dir) == before
  end

  # Breaks: --from, an item or an action refusing a room only areas/<a>.json holds, placing them
  # in a root room, an abstract or other bundled room, or a patch written to a new
  # rooms/<from>.json beside the bundle (a duplicate definition); a bundled room's name taken
  # for another kind (a dialogue's NPC).
  test "a bundled room takes --from, --area and an item placed in it", %{tmp_dir: tmp} do
    dir = cartridge(tmp)
    bundle(dir, "marsh")

    edit(dir, "areas/marsh.json", fn b ->
      put_in(b["rooms"]["_base"], %{"abstract" => true})
      |> put_in(["rooms", "zed"], b["rooms"]["marsh"])
    end)

    in_marsh = fn kind, name, from ->
      Starters.write(dir, kind, name, from, fn _, _ -> :ok end, {"marsh", nil})
    end

    {:ok, _} = Starters.write(dir, "rooms", "reeds", {"marsh", "east"})
    {:ok, _} = in_marsh.("items", "rope", nil)
    # Before bog: a bundle-only area's entry is the bundled marsh.
    {:ok, _} = Starters.write(dir, "npcs", "keeper")
    {:ok, _} = in_marsh.("dialogues", "greet", nil)
    {:ok, _} = in_marsh.("actions", "pull", nil)
    {:ok, _} = in_marsh.("rooms", "bog", {"marsh", "north"})

    assert read(dir, "areas/marsh.json")["rooms"]["marsh"]["exits"] == %{
             "east" => %{"to" => "reeds"},
             "north" => %{"to" => "bog"}
           }

    assert read(dir, "rooms/reeds.json")["exits"] == %{"west" => %{"to" => "marsh"}}
    assert read(dir, "areas/marsh/rooms/bog.json")["exits"] == %{"south" => %{"to" => "marsh"}}
    assert read(dir, "areas/marsh/items/rope.json")["location"]["room"] == "marsh"
    assert Map.has_key?(read(dir, "areas/marsh.json")["rooms"]["marsh"]["details"], "pull")
    # Only a room is taken from the bundle: the dialogue's NPC is the root's keeper, not "marsh".
    assert read(dir, "areas/marsh/dialogues/greet.json")["npc"] == "keeper"
    refute File.exists?(Path.join(dir, "rooms/marsh.json"))
    refute File.exists?(Path.join(dir, "areas/marsh/rooms/marsh.json"))
    assert {:ok, _, _} = Loka.Content.compile(dir)
  end

  # Break: two patches to one bundle, the second dropping the first (Map.put).
  test "patches to two rooms of one bundle both go into it", %{tmp_dir: tmp} do
    dir = cartridge(tmp)
    bundle(dir, "marsh")
    edit(dir, "areas/marsh.json", &put_in(&1["rooms"]["zed"], &1["rooms"]["marsh"]))
    east = %{"exits" => %{"east" => %{"to" => "reeds"}}}
    files = %{"rooms/marsh.json" => east, "rooms/zed.json" => east}

    assert Loka.Content.Starters.Area.into_bundles(files, dir) == %{
             "areas/marsh.json" => %{"rooms" => %{"marsh" => east, "zed" => east}}
           }
  end

  # Breaks: a hand-placed row flattened by the automatic rows, a layout.json appearing in a
  # cartridge that chose none, a bundled room's row missed.
  test "any starter adds only the rows an existing layout lacks", %{tmp_dir: tmp} do
    dir = cartridge(tmp)
    File.rm!(Path.join(dir, "layout.json"))
    {:ok, _} = Starters.write(dir, "rooms", "yard")
    refute File.exists?(Path.join(dir, "layout.json"))
    {:ok, _} = Starters.write(dir, "layout", "layout")
    edit(dir, "layout.json", fn _ -> [%{"room" => "start", "x" => 5, "y" => 2, "z" => 0}] end)
    {:ok, _} = Starters.write(dir, "text", "hello")

    assert read(dir, "layout.json") == [
             %{"room" => "start", "x" => 5, "y" => 2, "z" => 0},
             %{"room" => "yard", "x" => 6, "y" => 0, "z" => 0}
           ]

    bundle(dir, "marsh")
    {:ok, _} = Starters.write(dir, "text", "bye")

    assert List.last(read(dir, "layout.json")) == %{
             "room" => "marsh",
             "x" => 7,
             "y" => 0,
             "z" => 0
           }

    assert {:ok, _, _} = Loka.Content.compile(dir)
  end

  # Breaks: the alphabetically first room winning over the entry, or a template writing a partial
  # rooms/<entry>.json beside the entry's bundle.
  test "a room reference takes the entry, in a file or a bundle", %{tmp_dir: tmp} do
    dir = cartridge(tmp)
    {:ok, _} = Starters.write(dir, "rooms", "grove")
    {:ok, _} = Starters.write(dir, "items", "lamp")
    assert read(dir, "items/lamp.json")["location"]["room"] == "start"
    {:ok, _} = Starters.write(dir, "populations", "wolves")
    assert read(dir, "populations/wolves.json")["home"] == "start"

    bundle(dir, "marsh")
    edit(dir, "cartridge.json", &Map.put(&1, "entry", "marsh"))
    {:ok, _} = Starters.write(dir, "npcs", "thera")
    assert read(dir, "npcs/thera.json")["room"] == "marsh"
    {:ok, _} = Starters.write(dir, "items", "rope")
    assert read(dir, "items/rope.json")["location"]["room"] == "marsh"
    {:ok, _} = Starters.write(dir, "actions", "pull")
    refute File.exists?(Path.join(dir, "rooms/marsh.json"))
    assert {:ok, _, _} = Loka.Content.compile(dir)
  end

  # Breaks: a room reference demanding a plain room file when the only room is the bundled entry.
  test "items and npcs land in a bundled entry with no plain room", %{tmp_dir: tmp} do
    dir = cartridge(tmp)
    bundle(dir, "marsh")
    edit(dir, "cartridge.json", &Map.put(&1, "entry", "marsh"))
    File.rm!(Path.join(dir, "rooms/start.json"))
    {:ok, _} = Starters.write(dir, "items", "rope")
    {:ok, _} = Starters.write(dir, "npcs", "thera")
    assert read(dir, "items/rope.json")["location"]["room"] == "marsh"
    assert read(dir, "npcs/thera.json")["room"] == "marsh"
    {:ok, _} = Starters.write(dir, "replenish", "more")
    assert read(dir, "replenish/more.json")["to"]["room"] == "marsh"
  end

  # Breaks: "Fill the ~ lines" printed over an empty list (contradictory).
  test "the task prints nothing-left alone when no ~ remains", %{tmp_dir: tmp} do
    dir = cartridge(tmp)

    room = Path.join(dir, "rooms/start.json")
    File.write!(room, String.replace(File.read!(room), "\"~\"", "\"x\""))

    out =
      ExUnit.CaptureIO.capture_io(fn ->
        Mix.Tasks.Loka.New.run(~w(--cwd #{tmp} facts ready #{dir}))
      end)

    assert String.ends_with?(out, "\nNothing left to write. Run: bin/loka dev #{dir} --watch\n")
  end

  # Breaks: the second pair lost, --from read as a pair, a relative path resolved against the
  # repo instead of the caller, no next step, or a refused pair leaving the ones before it written.
  test "the task takes several pairs and ends with the next step", %{tmp_dir: tmp} do
    out =
      ExUnit.CaptureIO.capture_io(fn ->
        Mix.Tasks.Loka.New.run(
          ~w(--cwd #{tmp} cartridge mine rooms yard --from start east npcs thera)
        )
      end)

    dir = Path.join(tmp, "mine")
    assert read(dir, "rooms/yard.json")["exits"] == %{"west" => %{"to" => "start"}}
    assert read(dir, "npcs/thera.json")["room"] == "start"
    assert out =~ Path.join(dir, "npcs/thera.json") <> "\n"

    assert out =~ "Still to write:\n"
    assert out =~ "\nnpcs/thera.json (0 words written)\n  description\n  name\n  room_line\n"

    assert String.ends_with?(
             out,
             "Fill the ~ lines (bin/loka todo #{dir}), then run: bin/loka dev #{dir} --watch\n"
           )

    assert_raise Mix.Error,
                 ~r/^mix loka.new: unknown kind "shop"; one of: actions .* rooms scene services /,
                 fn ->
                   ExUnit.CaptureIO.capture_io(fn ->
                     Mix.Tasks.Loka.New.run(~w(--cwd #{tmp} items lamp shop x mine))
                   end)
                 end

    refute File.exists?(Path.join(dir, "items/lamp.json"))

    assert_raise Mix.Error, "mix loka.new: --from: no rooms/nowhere.json", fn ->
      ExUnit.CaptureIO.capture_io(fn ->
        Mix.Tasks.Loka.New.run(~w(--cwd #{tmp} items lamp rooms x --from nowhere east mine))
      end)
    end

    refute File.exists?(Path.join(dir, "items/lamp.json"))

    # A new cartridge made earlier in the same call goes too.
    assert_raise Mix.Error, ~r/no rooms\/nowhere/, fn ->
      ExUnit.CaptureIO.capture_io(fn ->
        Mix.Tasks.Loka.New.run(~w(--cwd #{tmp} cartridge fresh rooms x --from nowhere east))
      end)
    end

    refute File.exists?(Path.join(tmp, "fresh"))

    for args <- [
          [],
          ~w(npcs thera --from start east),
          ~w(rooms y --from start),
          ~w(cartridge a rooms y elsewhere)
        ] do
      assert_raise Mix.Error, ~r/^usage: mix loka.new/, fn -> Mix.Tasks.Loka.New.run(args) end
    end
  end

  # Breaks: an --area file written at the root, a --from neighbour of an area room left at the
  # root (the astray lint's case), a brand-new area folder refused or empty, an item in an area
  # placed in the entry, or an --area name escaping the cartridge.
  test "--area, a new area and --from an area room write into areas/<area>/", %{tmp_dir: tmp} do
    run = fn args -> ExUnit.CaptureIO.capture_io(fn -> Mix.Tasks.Loka.New.run(args) end) end
    run.(~w(--cwd #{tmp} cartridge mine areas marsh rooms reeds --from marsh east))
    run.(~w(--cwd #{tmp} rooms bog --area marsh items rope --area marsh rooms w --area m mine))
    run.(~w(--cwd #{tmp} rooms ford --from start north --area marsh mine))

    run.(
      ~w(--cwd #{tmp} areas edge npcs brennan --area edge npcs zed dialogues hi --area marsh mine)
    )

    dir = Path.join(tmp, "mine")

    assert read(dir, "areas/marsh/rooms/marsh.json")["exits"] == %{"east" => %{"to" => "reeds"}}
    assert read(dir, "areas/marsh/rooms/reeds.json")["exits"] == %{"west" => %{"to" => "marsh"}}

    assert read(dir, "areas/marsh/rooms/bog.json")["exits"] == %{}
    assert read(dir, "areas/m/rooms/w.json")["exits"] == %{}
    assert read(dir, "areas/marsh/items/rope.json")["location"]["room"] == "bog"
    assert read(dir, "areas/marsh/rooms/ford.json")["exits"] == %{"south" => %{"to" => "start"}}
    assert read(dir, "rooms/start.json")["exits"] == %{"north" => %{"to" => "ford"}}
    # Break: an area file naming another area's NPC (brennan sorts first), so compile refuses it.
    assert read(dir, "areas/marsh/dialogues/hi.json")["npc"] == "zed"

    assert Path.wildcard(Path.join(dir, "{rooms,items}/*.json")) == [
             Path.join(dir, "rooms/start.json")
           ]

    assert {:ok, _, _} = Loka.Content.compile(dir)

    before = snapshot(dir)
    File.write!(Path.join(tmp, "x.json"), "{}")

    bad =
      "mix loka.new: --area: an area is lowercase letters, digits and _, 64 at most (got ../..)"

    assert_raise Mix.Error, bad, fn -> run.(~w(--cwd #{tmp} rooms x --area ../.. mine)) end
    own = "mix loka.new: areas x is its own area: drop --area marsh"
    assert_raise Mix.Error, own, fn -> run.(~w(--cwd #{tmp} areas x --area marsh mine)) end

    assert_raise Mix.Error,
                 "mix loka.new: no rooms in areas/fen yet: bin/loka new areas fen first",
                 fn ->
                   run.(~w(--cwd #{tmp} items lamp --area fen mine))
                 end

    assert snapshot(dir) == before
    assert File.read!(Path.join(tmp, "x.json")) == "{}"
    refute File.exists?(Path.join(tmp, "rooms"))
  end

  # Breaks: an --area starter's companion files (a population's NPC, items and camp room, a
  # transport's routes, actions and far room) written at the root; or a file that exists (the root
  # NPC a transport stocks) copied into the area, a duplicate definition; or a scene for an area NPC
  # written at the root instead of its area's scenes/ (layout design section 7).
  test "--area puts every new file in the area; a scene goes to its NPC's area", %{tmp_dir: tmp} do
    run = fn args -> ExUnit.CaptureIO.capture_io(fn -> Mix.Tasks.Loka.New.run(args) end) end
    run.(~w(--cwd #{tmp} cartridge mine npcs keeper resources coin areas marsh))
    run.(~w(--cwd #{tmp} populations wolves --area marsh transports ferry --area marsh mine))
    run.(~w(--cwd #{tmp} npcs brennan --area marsh scene brennan hi scene keeper yo mine))
    dir = Path.join(tmp, "mine")

    assert dir
           |> Path.join("{rooms,npcs,items,populations,transports,actions}/*")
           |> Path.wildcard() ==
             Enum.map(~w(npcs/keeper.json rooms/start.json), &Path.join(dir, &1))

    assert MapSet.subset?(
             MapSet.new(~w(actions/ferry.json actions/ferry_back.json items/wolves_corpse.json
               items/wolves_item.json items/wolves_player_corpse.json npcs/wolves_npc.json
               populations/wolves.json rooms/ferry_far.json rooms/wolves_camp.json
               transports/ferry.json transports/ferry_back.json scenes/hi.scene)),
             dir
             |> Path.join("areas/marsh")
             |> Path.join("*/*")
             |> Path.wildcard()
             |> MapSet.new(&Path.relative_to(&1, Path.join(dir, "areas/marsh")))
           )

    assert read(dir, "npcs/keeper.json")["resource_starts"] == %{"coin" => 10}
    assert File.exists?(Path.join(dir, "scenes/yo.scene"))
    refute File.exists?(Path.join(dir, "scenes/hi.scene"))
    assert {:ok, _, _} = Loka.Content.compile(dir)

    # A bundled NPC's scene goes beside its bundle, in areas/<bundle>/scenes/ (no row: no layout).
    File.rm!(Path.join(dir, "layout.json"))
    bundle(dir, "fen")

    edit(
      dir,
      "areas/fen.json",
      &Map.put(&1, "npcs", %{"fenman" => read(dir, "npcs/keeper.json")})
    )

    run.(~w(--cwd #{tmp} scene fenman lo mine))
    assert File.exists?(Path.join(dir, "areas/fen/scenes/lo.scene"))
    assert {:ok, _, _} = Loka.Content.compile(dir)
  end

  # Break: a refusal after a pair merged into an author's file deletes it or leaves the merge.
  test "a refusal restores a hand-written file an earlier pair merged into", %{tmp_dir: tmp} do
    dir = cartridge(tmp)
    mine = ~s({"name":{"prose":"A cold cellar."},"description":{"prose":"Damp."},"exits":{}})
    File.write!(Path.join(dir, "rooms/start.json"), mine)

    assert_raise Mix.Error, ~r/no rooms\/nowhere/, fn ->
      ExUnit.CaptureIO.capture_io(fn ->
        Mix.Tasks.Loka.New.run(
          ~w(--cwd #{tmp} rooms yard --from start east rooms z --from nowhere east mine)
        )
      end)
    end

    assert File.read!(Path.join(dir, "rooms/start.json")) == mine
    refute File.exists?(Path.join(dir, "rooms/yard.json"))
  end

  # Break: a refused call deletes what it did not write (a scene saved in the editor meanwhile)
  # or leaves the directory it made, or loses the old bytes of a file it merged into.
  test "undo removes only what the run wrote", %{tmp_dir: tmp} do
    made = Path.join(tmp, "newdir")
    File.mkdir_p!(made)
    File.write!(Path.join(made, "mine.json"), "new")
    File.write!(Path.join(made, "bystander.scene"), "saved by the writer")
    File.write!(Path.join(tmp, "old.json"), "merged")
    File.mkdir_p!(Path.join(tmp, "gone/deeper"))
    File.write!(Path.join(tmp, "gone/deeper/f.json"), "x")

    Mix.Tasks.Loka.New.undo([
      {Path.join(tmp, "old.json"), "before", []},
      {Path.join(made, "mine.json"), nil, [made]},
      {Path.join(tmp, "gone/deeper/f.json"), nil,
       [Path.join(tmp, "gone/deeper"), Path.join(tmp, "gone")]}
    ])

    assert File.read!(Path.join(tmp, "old.json")) == "before"
    assert File.read!(Path.join(made, "bystander.scene")) == "saved by the writer"
    refute File.exists?(Path.join(made, "mine.json"))
    refute File.exists?(Path.join(tmp, "gone"))
  end

  # A spell's name is its word, letters alone.
  defp my("spell"), do: "lumen"
  defp my(kind), do: "my_#{kind}"

  defp cartridge(parent) do
    dir = Path.join(parent, "mine")
    {:ok, _} = Starters.write(dir, "cartridge", dir)
    dir
  end

  defp bundle(dir, key) do
    File.mkdir_p!(Path.join(dir, "areas"))
    room = Loka.Content.Starters.Parts.room()
    File.write!(Path.join(dir, "areas/#{key}.json"), JSON.encode!(%{"rooms" => %{key => room}}))
  end

  defp edit(dir, rel, change) do
    path = Path.join(dir, rel)
    File.write!(path, JSON.encode!(change.(JSON.decode!(File.read!(path)))))
  end

  defp snapshot(dir),
    do: for(p <- Path.wildcard(Path.join(dir, "**/*.json")), into: %{}, do: {p, File.read!(p)})

  defp read(dir, rel), do: dir |> Path.join(rel) |> File.read!() |> JSON.decode!()
end

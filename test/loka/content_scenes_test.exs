defmodule Loka.ContentScenesTest do
  # scene@1 source contract and independent hash; literal diagnostics follow cartridge.md.
  # It reaches these through Loka.Content.compile/1, not by name (bin/mutate_diff.sh):
  # mutate-covers: lib/loka/content/scenes.ex
  # mutate-covers: lib/loka/content/zones.ex
  # mutate-covers: lib/loka/content/resolve.ex
  use ExUnit.Case, async: true
  @moduletag :tmp_dir
  @src "cartridges/scene_sampler"
  @kat JSON.decode!(File.read!("protocol/fixtures/cartridge_scene_hash.json"))
  @expected ~s({"cartridge":#{@kat["canonical"]},"content_hash":"#{@kat["sha256"]}"})
  defp src(rel), do: JSON.decode!(File.read!(Path.join(@src, rel)))

  defp compile(dir, files) do
    File.cp_r!(@src, dir)
    for {rel, value} <- files, do: File.write!(Path.join(dir, rel), JSON.encode!(value))
    Loka.Content.compile(dir)
  end

  defp d(code, path, data \\ %{}, suggested \\ []),
    do: %{
      "severity" => "error",
      "code" => code,
      "path" => path,
      "message_key" => "diagnostics." <> String.downcase(code),
      "data" => data,
      "suggested_capabilities" => suggested
    }

  # Breaks: missing artifact scene map, short reference expansion, incorrect hashed FactSpec.
  test "modal scene compiles to the independent known answer with short and full refs", %{
    tmp_dir: dir
  } do
    assert Loka.Content.compile(@src) == {:ok, @expected, []}

    manifest =
      src("cartridge.json") |> update_in(["requires", "capabilities"], &Map.delete(&1, "fact"))

    assert compile(dir, %{"cartridge.json" => manifest}) == {:ok, @expected, []}
    s = src("scenes/bell_rung.json")

    full =
      put_in(s, ["on", "story_point"], %{
        "cartridge_id" => "scene_sampler",
        "cartridge_version" => "0.0.1",
        "kind" => "story_point",
        "key" => "lantern_resolved"
      })

    assert compile(dir, %{"scenes/bell_rung.json" => full}) == {:ok, @expected, []}
  end

  # Breaks: generic Key accepts filenames whose scene_ fact prefix exceeds Key's limit,
  # or a boundary fix rejects the longest valid scene key or duplicates generic diagnostics.
  test "scene filenames retain their stricter key limit", %{tmp_dir: dir} do
    for {length, suffix} <- [{58, nil}, {59, ".key"}, {64, ".key"}, {65, ""}] do
      source = Path.join(dir, Integer.to_string(length))
      File.cp_r!(@src, source)
      File.rm!(Path.join(source, "reactions/bell_after.json"))
      key = String.duplicate("k", length)

      File.rename!(
        Path.join(source, "scenes/bell_rung.json"),
        Path.join(source, "scenes/#{key}.json")
      )

      case suffix do
        nil ->
          assert {:ok, artifact, []} = Loka.Content.compile(source)
          compiled = JSON.decode!(artifact)
          assert :ok = Loka.Core.Contracts.validate("CartridgeArtifact", compiled)
          spec = compiled["cartridge"]["facts"]["scene_sampler@0.0.1:fact/scene_#{key}"]

          assert spec["key"] == "scene_" <> key

        _ ->
          assert Loka.Content.compile(source) ==
                   {:error,
                    [d("SCHEMA_VIOLATION", "scenes/" <> key <> suffix, %{"error" => "too_long"})]}
      end
    end
  end

  # Breaks: schema-valid steps out of sequence or unresolved trigger/text are admitted.
  test "scene subset and trigger references fail closed", %{tmp_dir: dir} do
    s = src("scenes/bell_rung.json")

    for {value, path, code, data} <- [
          {put_in(s, ["steps", Access.at(0)], %{"type" => "dialogue"}), ".steps[0].type",
           "SCHEMA_VIOLATION", %{"error" => "unknown_variant"}},
          {Map.put(s, "steps", [
             %{"type" => "narrate", "text" => "scene.bell_rung.bell"},
             %{"type" => "end"}
           ]), ".steps[1].type", "SCHEMA_VIOLATION", %{"error" => "not_in_enum"}},
          {Map.put(s, "control", "restricted"), ".control", "SCHEMA_VIOLATION",
           %{"error" => "unknown_variant"}},
          {Map.put(s, "treatment", "dream"), ".treatment", "SCHEMA_VIOLATION",
           %{"error" => "not_in_enum", "allowed" => "reverie"}},
          {update_in(s, ["on"], &Map.delete(&1, "story_point")), ".on", "SCHEMA_VIOLATION",
           %{"error" => "exclusive_properties"}},
          {put_in(s, ["on", "quest"], "ring_the_bell"), ".on", "SCHEMA_VIOLATION",
           %{"error" => "exclusive_properties"}},
          {put_in(s, ["on", "story_point"], "nope"), ".on.story_point", "UNRESOLVED_REFERENCE",
           %{"target" => "scene_sampler@0.0.1:story_point/nope"}},
          {put_in(s, ["on", "outcome"], "stay"), ".on.outcome", "UNRESOLVED_REFERENCE",
           %{"target" => "stay"}},
          {put_in(s, ["steps", Access.at(1), "text"], "scene.missing"), ".steps[1].text",
           "UNRESOLVED_REFERENCE", %{"target" => "scene.missing"}}
        ] do
      assert compile(dir, %{"scenes/bell_rung.json" => value}) ==
               {:error, [d(code, "scenes/bell_rung" <> path, data)]}
    end
  end

  # Breaks: two scenes start at one event; diagnostics must identify both authored sites.
  test "duplicate story-point outcome triggers name both scenes", %{tmp_dir: dir} do
    assert compile(dir, %{"scenes/bell_echo.json" => src("scenes/bell_rung.json")}) ==
             {:error,
              [
                d("DUPLICATE_DEFINITION", "scenes/bell_echo.on"),
                d("DUPLICATE_DEFINITION", "scenes/bell_rung.on")
              ]}
  end

  # Breaks: the compiler refuses an opening scene (`on: {start: true}`), drops its trigger or
  # its scene fact, admits a second opening scene, or stops requiring an outcome on a story point.
  test "an opening scene compiles once per cartridge; other triggers still need an outcome", %{
    tmp_dir: dir
  } do
    opening = %{
      "on" => %{"start" => true},
      "control" => "modal",
      "treatment" => "reverie",
      "steps" => [
        %{"type" => "narrate", "text" => "scene.bell_rung.bell"},
        %{"type" => "await_ack"},
        %{"type" => "end"}
      ]
    }

    assert {:ok, _, []} = Loka.Content.compile("cartridges/opening_sampler")
    assert {:ok, out, []} = compile(dir, %{"scenes/opening.json" => opening})
    c = JSON.decode!(out)["cartridge"]
    assert c["scenes"]["scene_sampler@0.0.1:scene/opening"]["on"] == %{"start" => true}
    assert c["facts"]["scene_sampler@0.0.1:fact/scene_opening"]["value_type"]["maximum"] == 1

    assert compile(Path.join(dir, "two"), %{
             "scenes/opening.json" => opening,
             "scenes/dawn.json" => opening
           }) ==
             {:error,
              [
                d("DUPLICATE_DEFINITION", "scenes/dawn.on"),
                d("DUPLICATE_DEFINITION", "scenes/opening.on")
              ]}

    s = src("scenes/bell_rung.json")

    assert compile(Path.join(dir, "no_outcome"), %{
             "scenes/bell_rung.json" => update_in(s, ["on"], &Map.delete(&1, "outcome"))
           }) ==
             {:error,
              [
                d("SCHEMA_VIOLATION", "scenes/bell_rung.on.outcome", %{
                  "error" => "missing_property"
                })
              ]}
  end

  # Breaks (loka-hcnlh.136): an `entered` trigger refused, its short room left unexpanded (the
  # loader rejects it), an unknown room or an outcome beside it admitted, or two scenes on one room.
  test "an entered scene names one room, expanded, and nothing else", %{tmp_dir: dir} do
    s = Map.put(src("scenes/bell_rung.json"), "on", %{"entered" => "village_green"})
    room = %{"cartridge_id" => "scene_sampler", "cartridge_version" => "0.0.1"}
    assert {:ok, out, []} = compile(dir, %{"scenes/bell_rung.json" => s})

    assert JSON.decode!(out)["cartridge"]["scenes"]["scene_sampler@0.0.1:scene/bell_rung"]["on"] ==
             %{"entered" => Map.merge(room, %{"kind" => "room", "key" => "village_green"})}

    # only a modal scene's on: a dialogue choice keyed `entered` still has its short refs expanded
    bram = src("dialogues/bram.json")
    {leave, choices} = Map.pop(bram["choices"], "leave")
    bram = %{bram | "choices" => Map.put(choices, "entered", leave)}
    assert {:ok, _, _} = compile(Path.join(dir, "choice"), %{"dialogues/bram.json" => bram})

    for {on, path, code, data} <- [
          {%{"entered" => "nowhere"}, ".on.entered", "UNRESOLVED_REFERENCE",
           %{"target" => "scene_sampler@0.0.1:room/nowhere"}},
          {%{"entered" => "village_green", "outcome" => "carry"}, ".on", "SCHEMA_VIOLATION", %{}}
        ] do
      assert compile(Path.join(dir, path), %{"scenes/bell_rung.json" => %{s | "on" => on}}) ==
               {:error, [d(code, "scenes/bell_rung" <> path, data)]}
    end

    assert compile(Path.join(dir, "two"), %{
             "scenes/bell_rung.json" => s,
             "scenes/bell_echo.json" => s
           }) ==
             {:error,
              [
                d("DUPLICATE_DEFINITION", "scenes/bell_echo.on"),
                d("DUPLICATE_DEFINITION", "scenes/bell_rung.on")
              ]}
  end

  # Breaks (loka-hcnlh.153): an `entered_area` scene refused, its rooms not written, unsorted,
  # unexpanded or taken from outside the area, an unknown area or an outcome beside it admitted,
  # a source `rooms` without an area admitted, or an area scene beside a scene of one of its rooms.
  test "an area scene starts on its area's rooms, written by the compiler", %{tmp_dir: dir} do
    s = Map.put(src("scenes/bell_rung.json"), "on", %{"entered_area" => "shore"})
    id = %{"cartridge_id" => "scene_sampler", "cartridge_version" => "0.0.1", "kind" => "room"}
    ref = &Map.put(id, "key", &1)

    # `rooms` moves those sampler rooms into areas/shore/
    area = fn name, rooms, files ->
      at = Path.join(dir, name)
      File.cp_r!(@src, at)
      File.mkdir_p!(Path.join(at, "areas/shore/rooms"))

      for r <- rooms,
          do:
            File.rename!(
              Path.join(at, "rooms/#{r}.json"),
              Path.join(at, "areas/shore/rooms/#{r}.json")
            )

      for {rel, value} <- files, do: File.write!(Path.join(at, rel), JSON.encode!(value))
      Loka.Content.compile(at)
    end

    on = &JSON.decode!(&1)["cartridge"]["scenes"]["scene_sampler@0.0.1:scene/bell_rung"]["on"]
    both = ~w(village_green ferry_landing)

    assert {:ok, out, []} = area.("both", both, %{"scenes/bell_rung.json" => s})
    rooms = [ref.("ferry_landing"), ref.("village_green")]
    assert on.(out) == %{"entered_area" => "shore", "rooms" => rooms}

    assert {:ok, out, []} = area.("one", ~w(village_green), %{"scenes/bell_rung.json" => s})
    assert on.(out) == %{"entered_area" => "shore", "rooms" => [ref.("village_green")]}

    for {name, on, path, code, data} <- [
          {"unknown", %{"entered_area" => "nowhere"}, ".on.entered_area", "UNRESOLVED_REFERENCE",
           %{"target" => "nowhere"}},
          {"outcome", %{"entered_area" => "shore", "outcome" => "carry"}, ".on",
           "SCHEMA_VIOLATION", %{}}
        ] do
      assert area.(name, both, %{"scenes/bell_rung.json" => %{s | "on" => on}}) ==
               {:error, [d(code, "scenes/bell_rung" <> path, data)]}
    end

    # source cannot write `rooms` for itself
    assert area.("rooms", both, %{
             "scenes/bell_rung.json" => %{s | "on" => %{"rooms" => ["village_green"]}}
           }) ==
             {:error,
              [
                d("SCHEMA_VIOLATION", "scenes/bell_rung.on", %{"error" => "exclusive_properties"}),
                d("SCHEMA_VIOLATION", "scenes/bell_rung.on.entered_area", %{
                  "error" => "missing_property"
                })
              ]}

    room = %{s | "on" => %{"entered" => "village_green"}}

    for {name, echo} <- [{"room", room}, {"twice", s}] do
      assert area.(name, both, %{"scenes/bell_rung.json" => s, "scenes/bell_echo.json" => echo}) ==
               {:error,
                [
                  d("DUPLICATE_DEFINITION", "scenes/bell_echo.on"),
                  d("DUPLICATE_DEFINITION", "scenes/bell_rung.on")
                ]}
    end

    # a room outside the area is no room of the area scene
    outside = %{room | "on" => %{"entered" => "ferry_landing"}}

    assert {:ok, _, []} =
             area.("outside", ~w(village_green), %{
               "scenes/bell_rung.json" => s,
               "scenes/bell_echo.json" => outside
             })
  end

  # Breaks: a scene end not derived into its story point's outcomes, an end outcome a choice
  # already claims, one fact assigned twice at scene end, or a scene-reached point key whose
  # story_point_<key> fact overflows a Key (53 characters), loads.
  test "scene end reaches its own story point outcome", %{tmp_dir: dir} do
    scene = src("scenes/bell_rung.json")
    m = put_in(src("cartridge.json"), ["requires", "kernel_api", "at_least"], "1.15")
    assign = %{"fact" => "bell_heard", "value" => true}
    ended = %{"story_point" => "lantern_resolved", "outcome" => "rung", "assign" => [assign]}
    files = &%{"cartridge.json" => m, "scenes/bell_rung.json" => Map.put(scene, "on_end", &1)}

    assert {:ok, bytes, _} = compile(Path.join(dir, "end"), files.(ended))

    # The derived point is the canonical one plus this scene's outcome.
    id = "scene_sampler@0.0.1:story_point/lantern_resolved"
    canonical = JSON.decode!(@kat["canonical"])["story_points"][id]

    scene_ref = %{
      canonical["outcomes"]["carry"]["dialogue"]
      | "kind" => "scene",
        "key" => "bell_rung"
    }

    assert JSON.decode!(bytes)["cartridge"]["story_points"][id] ==
             put_in(canonical, ["outcomes", "rung"], %{"scene" => scene_ref})

    long = String.duplicate("p", 52)

    assert {:ok, _, _} =
             compile(Path.join(dir, "key52"), files.(%{ended | "story_point" => long}))

    for {name, s, path, code} <- [
          {"outcome", %{ended | "outcome" => "carry"}, "on_end", "DUPLICATE_DEFINITION"},
          {"key53", %{ended | "story_point" => long <> "p"}, "on_end.story_point",
           "SCHEMA_VIOLATION"},
          {"assign", %{ended | "assign" => [assign, assign]}, "on_end.assign",
           "DUPLICATE_DEFINITION"}
        ] do
      assert compile(Path.join(dir, name), files.(s)) ==
               {:error, [d(code, "scenes/bell_rung." <> path)]}
    end
  end

  # Breaks: engine fact reservation misses any authored definition or consequence write site.
  test "content can read but cannot define or assign a scene fact", %{tmp_dir: dir} do
    f = src("facts.json")
    spec = @kat["value"]["facts"]["scene_sampler@0.0.1:fact/scene_bell_rung"] |> Map.delete("key")

    assert compile(dir, %{"facts.json" => put_in(f, ["facts", "scene_bell_rung"], spec)}) ==
             {:error, [d("RESERVED_FACT", "facts.facts.scene_bell_rung")]}

    write = %{"op" => "fact.assign", "fact" => "scene_bell_rung", "value" => 1}

    for {rel, path, diagnostic} <- [
          {"actions/coil_rope.json", ["outcomes", "success", "steps"],
           "actions/coil_rope.outcomes.success.steps[0].fact"},
          {"reactions/bell_after.json", ["steps"], "reactions/bell_after.steps[0].fact"},
          {"dialogues/bram.json", ["choices", "carry", "steps"],
           "dialogues/bram.choices.carry.steps[0].fact"}
        ] do
      # The sentence names the fact, so the fault carries it (not only the path's last step).
      assert compile(dir, %{rel => put_in(src(rel), path, [write])}) ==
               {:error, [d("RESERVED_FACT", diagnostic, %{"field" => "scene_bell_rung"})]}
    end
  end

  # Breaks: a scene definition bypasses its owning capability.
  test "scene definitions require scene@1", %{tmp_dir: dir} do
    File.cp_r!(@src, dir)
    File.rm!(Path.join(dir, "reactions/bell_after.json"))
    File.rm!(Path.join(dir, "scenes/rope_reverie.json"))
    m = src("cartridge.json") |> update_in(["requires", "capabilities"], &Map.delete(&1, "scene"))
    File.write!(Path.join(dir, "cartridge.json"), JSON.encode!(m))

    assert Loka.Content.compile(dir) ==
             {:error,
              [
                d("UNDECLARED_CAPABILITY", "scenes/bell_rung", %{"capability" => "scene"}, [
                  "scene@1"
                ])
              ]}
  end
end

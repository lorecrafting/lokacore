defmodule Loka.Content.Starters.World do
  @moduledoc false
  # The starters that bundle several files: a transport pair and a population with the
  # combat, death and calendar settings the engine requires of it (Templates.kinds lists them).
  import Loka.Content.Starters.Parts
  alias Loka.Content.Starters.Merge

  # A pair of routes between the first room and a new far room, each behind a detail.
  def transport(name, c) do
    [here, far, there] = [c["rooms"], "#{name}_far", "#{name}_back"]

    route = fn from, to, key, back ->
      %{"transports/#{key}.json" => leg(from, to, key, back, name, c)}
    end

    detail = fn key ->
      %{
        "details" => %{
          name => %{
            "aliases" => [name],
            "description" => p(),
            "transport" => %{"route" => key, "title" => p()}
          }
        }
      }
    end

    %{
      "rooms/#{far}.json" => Map.merge(room(), detail.(there)),
      "rooms/#{here}.json" => detail.(name),
      "npcs/#{c["npcs"]}.json" => stock(c),
      "text.json" => %{"transport.unaffordable" => "~"}
    }
    |> Map.merge(route.(here, far, name, there))
    |> Map.merge(route.(far, here, there, name))
    |> Map.merge(ride(name))
    |> Map.merge(ride(there))
  end

  defp leg(from, to, key, back, detail, c) do
    %{
      "room" => from,
      "detail" => detail,
      "destination" => to,
      "reverse" => back,
      "recipient" => c["npcs"],
      "currency" => c["resources"],
      "fare" => 1,
      "recovery_rooms" => [to],
      "action" => key,
      "name" => p(),
      "narration" => p()
    }
  end

  defp ride(key) do
    %{
      "actions/#{key}.json" => %{
        "name" => p(),
        "command" => "use_transport",
        "target" => %{"kind" => "entity", "scopes" => ["inspectable_details"]},
        "input" => ["route", "quoted_fare"],
        "priority" => 0,
        "accessibility" => p()
      }
    }
  end

  # A template NPC, its corpse and a second reciprocal room, as encounter_sampler does, with the
  # combat, death and calendar settings a population needs.
  # world.carry requires the loot item's mass too (Entities.carry); 1 gram as a new item, so a
  # copy out of the template weighs something (corpses stay 0).
  # mutate-skip: loot in a template is never stock (held?), so no check reads 1 over 0 here
  @mass 1
  def population(name, c) do
    [home, camp] = [c["rooms"], "#{name}_camp"]
    corpse = get_in(c, ["world", "death", "npc_corpse"]) || "#{name}_corpse"
    # night falls and a member walks by the world's own day (population.ex plan_errors)
    %{"hours_per_day" => hours, "units_per_hour" => hour} =
      Map.merge(calendar(), c["calendar"] || %{})

    fights(name, c)
    |> Map.merge(bodies(name, home))
    |> Map.merge(%{
      "rooms/#{camp}.json" => Map.put(room(), "exits", %{"west" => %{"to" => home}}),
      "rooms/#{home}.json" => %{"exits" => %{"east" => %{"to" => camp}}},
      "populations/#{name}.json" => %{
        "npc" => "#{name}_npc",
        "item" => "#{name}_item",
        "corpse" => corpse,
        "home" => home,
        "area" => [home, camp],
        "cap" => 1,
        "day_target" => 1,
        "night_target" => 1,
        "night_start" => div(hours * 5, 6),
        "night_end" => div(hours, 4),
        "replacement_delay" => hour,
        "wander_interval" => hour
      }
    })
  end

  # The member NPC and the loot item, both templates.
  defp bodies(name, home) do
    member = %{
      "room" => home,
      "spawn_template" => true,
      "hp" => resource(),
      "attack" => %{"chance" => 50, "damage_min" => 1, "damage_max" => 1}
    }

    %{
      "npcs/#{name}_npc.json" => Map.merge(thing("#{name}_npc"), member),
      "items/#{name}_item.json" =>
        Map.merge(thing("#{name}_item"), %{
          "location" => %{"in" => "template"},
          "mass_grams" => @mass
        })
    }
  end

  # Dying as the engine needs it whole: two corpses, hp and mv, and where the player wakes. A world has one
  # death setup, so nothing where it has it.
  def death(_, %{"world" => %{"death" => _}}), do: %{}

  def death(name, c) do
    [npc, player] = ["#{name}_corpse", "#{name}_player_corpse"]

    death = %{
      "player_corpse" => player,
      "npc_corpse" => npc,
      "shrine" => c["entry"],
      "restore" => Map.new(~w(hp mv), &{&1, min(10, get_in(c, ["pools", &1, "maximum"]) || 10)})
    }

    %{
      "items/#{npc}.json" => corpse(npc),
      "items/#{player}.json" => corpse(player),
      "resources.json" => %{"resources" => %{"hp" => resource(), "mv" => resource()}},
      "cartridge.json" => %{"world" => %{"death" => death}}
    }
  end

  # Fights: dying, and the calendar, numbers and words a blow needs. A world with hours of its own keeps
  # its calendar as it is: this one's sunrise is counted in its own day. No round is due while no time passes.
  def fights(name, c) do
    lines = lines(c)
    day = if c["calendar"]["hours_per_day"], do: %{}, else: %{"calendar" => calendar()}
    clock = if c["still"], do: %{"time_policy" => %{"profile" => "real_elapsed", "rate" => 50}}
    settings = day |> Map.merge(clock || %{}) |> Map.put("world", %{"combat" => combat(lines)})

    death(name, c)
    |> Map.update("cartridge.json", settings, &Merge.merge(&1, settings))
    |> Map.put("text.json", Map.new(lines, &{"combat.#{&1}", "~"}))
  end

  # Where people join the player they fight beside them, which has two lines more (combat.ex `group`).
  defp lines(%{"world" => %{"group" => %{"member" => _}}}),
    do: combat_lines() ++ ~w(ally_hit ally_miss)

  defp lines(_), do: combat_lines()

  defp corpse(key),
    do:
      Map.merge(thing(key), %{
        "location" => %{"in" => "template"},
        "mass_grams" => 0,
        "container" => true
      })

  defp combat(lines) do
    narration = Map.new(lines, &{&1, "combat.#{&1}"})

    %{
      "player_attack" => %{"chance" => 100, "damage_min" => 1, "damage_max" => 1},
      "interval" => 150,
      "sleep_multiplier" => 2,
      "flee_multiplier" => 2,
      "narration" => narration
    }
  end

  defp calendar do
    solar =
      for {at, phase} <- [{18_000, "dawn"}, {25_200, "day"}, {64_800, "dusk"}, {72_000, "night"}],
          do: %{"at" => at, "phase" => phase}

    %{
      "start" => 28_800,
      "units_per_hour" => 3600,
      "hours_per_day" => 24,
      "subdivisions_per_hour" => 60,
      "solar" => solar
    }
  end
end

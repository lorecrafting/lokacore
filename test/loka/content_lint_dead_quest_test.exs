defmodule Loka.ContentLintDeadQuestTest do
  # The three quests no one could finish in the prompting audit's small game (loka-r00p3), each as it
  # was first written, and as it was played to the end; then a person filled up before the hand-in (loka-5pgif).
  use ExUnit.Case, async: true

  alias Loka.Content.LintDeadQuest

  @quest %{
    "objective" => %{
      "evidence" => "current_state",
      "policy" => %{"op" => "has_item", "item" => "rope"}
    }
  }
  @hand_in %{
    "quest" => "bell",
    "roles" => %{"rope" => %{"role" => "item", "item" => "rope"}},
    "choices" => %{"give_rope" => %{"hand_over" => %{"item" => "rope", "to" => "ysa"}}}
  }
  @played %{
    "quests/bell.json" => @quest,
    "items/rope.json" => %{"give_allowed" => false},
    "dialogues/ysa.json" => %{"choices" => %{"take_job" => %{"accept" => "bell"}}},
    "dialogues/ysa_hand_in.json" => @hand_in
  }

  defp lint(changed), do: LintDeadQuest.run(Map.merge(@played, changed))

  test "the quest as it was finished has no finding" do
    assert lint(%{}) == []
  end

  test "a quest's item that can be given away is a finding, unless a deadline ends the quest" do
    loose = %{"items/rope.json" => %{}}

    assert ["items/rope.json: the player can give this away" <> _] = lint(loose)

    timed = Map.put(@quest, "deadline", %{"after" => 60})
    assert lint(Map.put(loose, "quests/bell.json", timed)) == []
  end

  test "a reaction that resolves the quest after its item is handed over is a finding" do
    talk = Map.delete(@hand_in, "quest")

    reaction = %{
      "on" => %{"event" => "choice_resolved", "choice" => "give_rope"},
      "steps" => [%{"op" => "quest.resolve", "quest" => "bell", "outcome" => "done"}]
    }

    broken = %{"dialogues/ysa_hand_in.json" => talk, "reactions/done.json" => reaction}
    assert ["reactions/done.json: choice give_rope hands over rope" <> _] = lint(broken)

    # Resolving on a choice that keeps the item is the ordinary form.
    shown = put_in(talk, ["choices", "give_rope"], %{"label" => "l"})
    assert lint(%{broken | "dialogues/ysa_hand_in.json" => shown}) == []
  end

  test "a talk that needs the item before it offers the job is a finding" do
    one_talk = put_in(@hand_in, ["choices", "take_job"], %{"accept" => "bell"})

    assert ["dialogues/ysa.json: roles.rope is an item, so choice take_job" <> _] =
             lint(%{"dialogues/ysa.json" => one_talk})
  end

  # Ysa has one place, and a cup lies in the square: given first, it takes the rope's.
  @ysa %{"capacity" => 1, "room" => "square"}
  @cup %{"location" => %{"in" => "room", "room" => "square"}}
  @full %{
    "cartridge.json" => %{"world" => %{"carry" => %{"max_grams" => 100}}},
    "npcs/ysa.json" => @ysa,
    "items/cup.json" => @cup,
    "items/rope.json" => Map.put(@cup, "give_allowed", false),
    "dialogues/ysa_hand_in.json" =>
      put_in(@hand_in, ["roles", "ysa"], %{"role" => "npc", "npc" => "ysa"})
  }
  defp filled(changed), do: lint(Map.merge(@full, changed))

  test "a person whose places the player can use up before the hand-in is a finding" do
    assert ["dialogues/ysa_hand_in.json: ysa's capacity is 1" <> rest] = filled(%{})
    assert rest =~ "choice give_rope could never be picked"
    assert rest =~ "raise it above 1"

    assert [more] = filled(%{"items/bowl.json" => @cup})
    assert more =~ "raise it above 2"

    # What they hold at the start takes a place too.
    ring = %{"location" => %{"in" => "npc", "npc" => "ysa"}}
    two = %{"npcs/ysa.json" => %{@ysa | "capacity" => 2}, "items/ring.json" => ring}
    assert ["dialogues/ysa_hand_in.json: ysa's capacity is 2" <> rest] = filled(two)
    assert rest =~ "raise it above 2"
  end

  test "a person the player cannot fill is no finding" do
    for ysa <- [%{@ysa | "capacity" => 2}, Map.delete(@ysa, "capacity")],
        do: assert(filled(%{"npcs/ysa.json" => ysa}) == [])

    # Kept from Give, nailed down, too heavy to carry, or not in the world yet.
    for cup <- [
          Map.put(@cup, "give_allowed", false),
          Map.put(@cup, "locks", %{"get" => %{"op" => "any", "items" => []}}),
          Map.put(@cup, "mass_grams", 101),
          %{"location" => %{"in" => "template"}}
        ],
        do: assert(filled(%{"items/cup.json" => cup}) == [])

    assert [_] = filled(%{"items/cup.json" => Map.put(@cup, "mass_grams", 100)})
  end

  test "a person something can take from again is no finding" do
    back = %{
      "roles" => %{
        "cup" => %{"role" => "item", "item" => "cup"},
        "her" => %{"role" => "npc", "npc" => "ysa"}
      },
      "choices" => %{"back" => %{"receive" => %{"item" => "cup", "from" => "her"}}}
    }

    takes = %{"from" => %{"in" => "npc", "npc" => "ysa"}, "to" => %{"in" => "room"}}
    moves = %{"on" => %{}, "steps" => [%{"op" => "item.move", "room" => "square"}]}

    for change <- [
          %{"dialogues/ysa_back.json" => back},
          %{"replenish/tidy.json" => takes},
          %{"reactions/rots.json" => moves},
          %{"cartridge.json" => %{"world" => %{"theft" => %{}}}},
          %{"npcs/ysa.json" => Map.put(@ysa, "shop", %{})}
        ],
        do: assert(filled(change) == [], inspect(change))

    # Another person's place is not hers.
    other = put_in(back, ["roles", "her", "npc"], "bram")
    assert [_] = filled(%{"dialogues/bram_back.json" => other})
    assert [_] = filled(%{"replenish/tidy.json" => put_in(takes, ["from", "npc"], "bram")})
  end
end

defmodule Loka.ContentLintDeadQuestTest do
  # The three quests no one could finish in the prompting audit's small game (loka-r00p3), each as it
  # was first written, and as it was played to the end.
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
end

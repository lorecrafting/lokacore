defmodule Loka.Content.Topics do
  @moduledoc "Declared Boolean topic grants and self-luminous discovery references."
  import Loka.Content.Source, only: [diag: 2, diag: 3, at: 2]
  import Loka.Content.Refs, only: [reference: 6, resolve: 4]

  def check(nil, _, _), do: []

  def check(m, defs, {_, text}) do
    ts = for {_, {rel, _, d}} <- defs["topic"], do: {rel, d}

    Enum.flat_map(ts, &(topic(&1, ts, m, defs, text) ++ used(&1))) ++
      books(m, defs) ++ perception(m, defs) ++ markers(defs, text)
  end

  @doc "Each topic's used_when, as `{rel, steps, root}`."
  def conditions(defs),
    do:
      for(
        {_, {rel, steps, %{"used_when" => w}}} <- defs["topic"] || %{},
        do: {rel, steps ++ ["used_when"], w}
      )

  defp topic({rel, d}, ts, m, defs, text) do
    fact(rel, [], d, m, defs) ++
      if(text != :unknown and not is_map_key(text, d["name"]),
        do: [diag("UNRESOLVED_REFERENCE", at(rel, ["name"]), %{"target" => d["name"]})],
        else: []
      ) ++
      if(Enum.count(ts, fn {_, other} -> other["fact"] == d["fact"] end) > 1,
        do: [diag("DUPLICATE_DEFINITION", at(rel, ["fact"]))],
        else: []
      )
  end

  # A used_when that holds before the topic is heard, or as soon as it is: no one would ever see the topic.
  defp used({rel, %{"used_when" => %{"items" => []}}}),
    do: [diag("SCHEMA_VIOLATION", at(rel, ["used_when", "items"]), %{"error" => "too_few_items"})]

  defp used(
         {rel,
          %{"fact" => f, "used_when" => %{"op" => "fact_compare", "fact" => f, "equals" => true}}}
       ),
       do: [
         diag("OUTCOME_MISMATCH", at(rel, ["used_when", "fact"]), %{
           "why" => "topic_used_by_itself"
         })
       ]

  defp used(_), do: []

  defp fact(rel, steps, d, m, defs) do
    reference(rel, steps, "fact", d, m, defs) ++
      case resolve(d["fact"], "fact", m, defs) do
        {_, _, f} ->
          if f["value_type"] == %{"type" => "bool", "default" => false} and
               f["scopes"] == ["player"],
             do: [],
             else: [diag("FACT_TYPE_MISMATCH", at(rel, steps ++ ["fact"]))]

        _ ->
          []
      end
  end

  defp books(m, defs) do
    for {_, {rel, _, item}} <- defs["item"],
        readable = item["readable"],
        readable != nil,
        error <-
          if(readable["topic"],
            do: reference(rel, ["readable"], "topic", readable, m, defs),
            else: []
          ),
        do: error
  end

  defp markers(defs, text) do
    for {_, {rel, _, room}} <- defs["room"],
        {key, detail} <- Map.get(room, "details", %{}),
        detail["perception"] != nil,
        title = detail["perception"]["title"],
        text != :unknown and not is_map_key(text, title),
        do:
          diag("UNRESOLVED_REFERENCE", at(rel, ["details", key, "perception", "title"]), %{
            "target" => title
          })
  end

  defp perception(m, defs) do
    for {_, {rel, _, n}} <- defs["npc"],
        n["perception"] != nil,
        error <- fact(rel, ["perception"], %{"fact" => n["perception"]["discovered"]}, m, defs),
        do: error
  end
end

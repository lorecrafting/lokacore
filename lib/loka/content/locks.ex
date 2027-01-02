defmodule Loka.Content.Locks do
  @moduledoc """
  Toolbox row G7 (access locks): a `put` lock only a container item may carry (SCHEMA_VIOLATION invalid_value at its locks.put).
  The lock roots join the conditions in
  Loka.Content.RoomParts.conditions/1 and Loka.Content.Entities.conditions/1. A lock's and a barrier's
  `<name>_reason` is a text key of the catalog (the schema refuses one without its policy).
  """
  import Loka.Content.Source, only: [at: 2, diag: 3]

  # A missing or schema-invalid manifest (nil) has its own diagnostics.
  def check(nil, _), do: []

  def check(_, defs) do
    for {_, {rel, [], %{"locks" => %{"put" => _}} = i}} <- defs["item"] || %{},
        i["container"] != true,
        do: diag("SCHEMA_VIOLATION", at(rel, ["locks", "put"]), %{"error" => "invalid_value"})
  end

  @doc "UNRESOLVED_REFERENCE for each lock's or barrier's reason without a catalog entry."
  def texts(_, :unknown), do: []

  def texts(defs, text) do
    for kind <- ~w(barrier room structure item npc),
        {_, {rel, [], d}} <- defs[kind] || %{},
        {steps, key} <- reasons(d),
        not is_map_key(text, key),
        do: diag("UNRESOLVED_REFERENCE", at(rel, steps), %{"target" => key})
  end

  # A barrier's stand beside its policies; any other's in its locks and its exits'.
  defp reasons(d) do
    exits = for {dir, e} <- d["exits"] || %{}, do: {["exits", dir, "locks"], e["locks"]}

    for {steps, held} <- [{[], d}, {["locks"], d["locks"]} | exits],
        {f, key} <- held || %{},
        String.ends_with?(f, "_reason"),
        do: {steps ++ [f], key}
  end
end

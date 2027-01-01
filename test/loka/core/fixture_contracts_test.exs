defmodule Loka.Core.FixtureContractsTest do
  # One test per protocol/fixtures/<name>_contracts.json, and per composition fixture that also
  # lists "contracts". A fixture is a flat case list, a {"contracts": [...]} list, or
  # {"bases", "cases"} where a case edits its base by path, set, omit or replace. A case with
  # "errors" must match them exactly; otherwise only "valid".
  use ExUnit.Case, async: true
  alias Loka.Core.Contracts

  # container_contracts.json names no contract; content_items_test.exs validates it as ItemDefinition.
  for file <-
        Path.wildcard("protocol/fixtures/*_contracts.json") ++
          for(
            n <- ~w(corpse_creation entity_resource escort patrol resource_recovery),
            do: "protocol/fixtures/#{n}.json"
          ),
      name = Path.basename(file, ".json"),
      name != "container_contracts" do
    # Breaks: a wire contract admits a missing field, malformed ref, out-of-range value or open
    # variant the fixture refuses, or refuses a valid control.
    test "#{name} boundaries match the literal fixture answers" do
      fixture = JSON.decode!(File.read!(unquote(file)))

      for {c, base} <- cases(fixture) do
        value = value(c, base)
        check(Contracts.validate(base["contract"], value), c, c["errors"])

        if variant = base["variant"] do
          schema =
            Enum.find(
              Contracts.defs()[base["contract"]]["oneOf"],
              &(&1["properties"][variant["field"]]["const"] == variant["value"])
            )

          assert schema, c["name"]
          defs = Map.put(Contracts.defs(), "Variant", schema)
          check(Contracts.validate("Variant", value, defs), c, c["variant_errors"] || c["errors"])
        end
      end
    end
  end

  defp cases(%{"bases" => bases, "cases" => cases}),
    do: Enum.map(cases, &{&1, Map.fetch!(bases, &1["base"])})

  # The rows of entity_resource.json name no contract: they are all NpcHp.
  defp cases(%{"contracts" => cases}),
    do: Enum.map(cases, &{&1, Map.put_new(&1, "contract", "NpcHp")})

  defp cases(cases) when is_list(cases), do: Enum.map(cases, &{&1, &1})

  defp value(c, base) do
    value =
      cond do
        Map.has_key?(c, "replace") -> c["replace"]
        file = base["value_fixture"] -> JSON.decode!(File.read!(file))["value"]
        true -> base["value"]
      end

    value = if set = c["set"], do: Map.merge(value, set), else: value
    value = if is_binary(c["omit"]), do: Map.delete(value, c["omit"]), else: value
    if path = c["path"], do: changed(value, path, c), else: value
  end

  defp changed(_v, [], c), do: c["value"]
  defp changed(v, [field], %{"omit" => true}), do: Map.delete(v, field)
  defp changed(v, [field], c) when is_integer(field), do: List.replace_at(v, field, c["value"])
  defp changed(v, [field], c), do: Map.put(v, field, c["value"])

  defp changed(v, [field | rest], c) when is_integer(field),
    do: List.update_at(v, field, &changed(&1, rest, c))

  defp changed(v, [field | rest], c), do: Map.update!(v, field, &changed(&1, rest, c))

  defp check(result, %{"errors" => _} = c, errors) do
    expected = Enum.map(errors, &%{path: &1["path"], code: String.to_atom(&1["code"])})
    assert result == if(expected == [], do: :ok, else: {:error, expected}), c["name"] || c["id"]
  end

  defp check(result, c, _errors), do: assert(result == :ok == c["valid"], c["name"] || c["id"])

  # The one case whose op is malformed on purpose (MALFORMED in kernel/ts/test/composition.test.ts).
  @malformed "advance-helpless-never-empty"

  # Breaks: a delta op, a fault or a mutation target that the engine writes is refused by its contract.
  for name <-
        ~w(bleed_composition composition c4_pack_composition crow_composition crow_review_composition
                 encounter_composition escort expedition knowledge_composition liquid_composition patrol
                 population_composition population_suppression water_composition) do
    test "#{name}: every case's delta and answer satisfy their contracts" do
      for c <- fixture(unquote(name))["cases"] do
        valid = Contracts.validate("StateDelta", %{"ops" => c["ops"]}) == :ok
        assert valid == (c["id"] != @malformed), c["id"]

        case c["expected"] do
          %{"fault" => f} ->
            assert Contracts.validate("DecisionResult", f) == :ok, c["id"]

          %{"changes" => rows} ->
            for r <- rows,
                do: assert(Contracts.validate("MutationTarget", r["target"]) == :ok, c["id"])
        end
      end
    end
  end

  # Breaks: generic admission accepts an active wound without one of its required occurrence fields.
  test "active bleed contract rejects missing occurrence fields" do
    [op | _] = hd(fixture("bleed_composition")["cases"])["ops"]

    for field <- ~w(effect source_id ends_at next_tick_at job_id) do
      value = Map.delete(op["value"], field)

      assert Contracts.validate("BleedRow", value) ==
               {:error, [%{path: "/" <> field, code: :missing_property}]}

      assert Contracts.validate("DeltaOp", Map.put(op, "value", value)) ==
               {:error, [%{path: "/value/" <> field, code: :missing_property}]}
    end
  end

  # Breaks: requiredUnless accepts only its first alternative or no binding at all, or a bleed
  # cancellation can share another binding.
  test "a job cancellation names exactly one whole binding" do
    id = "11111111-2222-4333-8444-555555555555"
    op = %{"op" => "job.cancel", "writer_group" => 0, "job_id" => id}
    bleed = Map.merge(op, %{"bleed_body_id" => id, "bleed_generation" => 1})
    crow = Map.merge(op, %{"crow_member_id" => id, "crow_generation" => 1})

    assert Contracts.validate("DeltaOp", bleed) == :ok
    assert Contracts.validate("DeltaOp", crow) == :ok
    assert {:error, _} = Contracts.validate("DeltaOp", op)

    assert Contracts.validate("DeltaOp", Map.put(bleed, "sight_member_id", id)) ==
             {:error, [%{path: "", code: :exclusive_properties}]}

    assert Contracts.validate("DeltaOp", Map.delete(bleed, "bleed_generation")) ==
             {:error, [%{path: "/bleed_generation", code: :missing_property}]}

    assert Contracts.validate(
             "DeltaOp",
             bleed |> Map.delete("bleed_body_id") |> Map.put("encounter_id", id)
           ) == {:error, [%{path: "/bleed_body_id", code: :missing_property}]}
  end

  # Breaks: a crow job is scheduled for a phase that has no job.
  test "a crow-bound schedule names a phase of the closed list" do
    c =
      Enum.find(
        fixture("crow_composition")["cases"] ++ fixture("crow_review_composition")["cases"],
        &(&1["id"] == "schedule-phase-bound-crow-job")
      )

    assert {:error, _} =
             Contracts.validate("DeltaOp", %{hd(c["ops"]) | "crow_phase" => "paused_return"})
  end

  defp fixture(name), do: JSON.decode!(File.read!("protocol/fixtures/#{name}.json"))
end

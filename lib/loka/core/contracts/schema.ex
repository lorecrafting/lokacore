defmodule Loka.Core.Contracts.Schema do
  @moduledoc """
  The closed JSON Schema 2020-12 subset of `protocol/*.schema.json` (spec 04 §12, 14 §R3).

  `flatten!/1` checks every schema and merges all `$defs` into one map keyed by contract
  name, rewriting each `$ref` to the target name. Anything outside the subset raises, so
  compilation and generation fail closed.

  The subset: annotations `$schema`, `$id`, `$comment`, `title`, `description`, `examples` (`$defs` only
  at document level); a schema has one `type` or else exactly one of `$ref`, `enum`,
  `const`, `oneOf`, `anyOf`. Per type: object either `properties`, `required`,
  `additionalProperties` (always `false`), optional `exactlyOneRequired` naming
  two or more declared properties, or, as a map, no `properties` and
  `additionalProperties` as the schema of every value, with optional `propertyNames`
  (exactly `{"pattern": ...}`) and `maxProperties`; array `items` (required), `minItems`,
  `maxItems`, `uniqueItems`; string `pattern`, `minLength`, `maxLength`; integer `minimum`,
  `maximum`; string, integer and boolean `enum`, `const`. `enum` and `const` values are scalars.
  `oneOf` branches are inline objects, each with exactly one `const` property, the same
  required property in every branch with distinct values (the discriminator). `anyOf` has two
  or more branches, each a `type` or `$ref` resolving to a different one of string, integer
  boolean and null, or exactly object and null, so a value's JSON type selects its branch. A `$ref` may
  name its own or an enclosing contract; recursion is bounded by the value, and decoded
  values by the canonical depth limit.

  `pattern` is limited to a grammar that PCRE (Elixir, compiled with
  `[:unicode, :dollar_endonly]`) and JavaScript (`u` flag) read the same way: anchored
  `^...$`; literals `A-Z a-z 0-9 _ @ : / -` and the escape `\\.`; classes `[...]` or
  `[^...]` of `A-Z a-z 0-9 _ .`, ranges of those, `\\.`, `\\-` and a trailing `-`; groups
  `(...)` and lookahead `(?=...)`; `|`; one quantifier `? * +`, `{n}`, `{n,m}` (optionally
  lazy `?`) after a literal, escape or class only, never after `)`. No `.` outside a class,
  `\\s \\w \\d \\b \\p`, inline flags or other escapes.
  """

  @annotations ~w($schema $id $comment title description examples)
  @by_type %{
    "object" =>
      ~w(type properties required requiredUnless dependentRequired exactlyOneRequired additionalProperties propertyNames maxProperties),
    "array" => ~w(type items minItems maxItems uniqueItems),
    "string" => ~w(type enum const pattern minLength maxLength),
    "integer" => ~w(type enum const minimum maximum),
    "boolean" => ~w(type enum const),
    "null" => ~w(type)
  }
  @untyped ~w($ref enum const oneOf anyOf)
  @scalar_types ~w(string integer boolean null)
  @counts ~w(minItems maxItems minLength maxLength maxProperties)
  @class_atom ~S"(?:[A-Za-z0-9_.](?:-[A-Za-z0-9_.])?|\\[.-])"
  @atom ~S"(?:[A-Za-z0-9_@:/-]|\\\.|\[\^?" <> @class_atom <> ~S"+-?\])"
  @token "(?:" <> @atom <> ~S"(?:(?:[?*+]|\{[0-9]+(?:,[0-9]+)?\})\??)?|\((?:\?=|(?!\?))|\)|\|)"
  @portable "^\\^" <> @token <> "*\\$$"

  @doc """
  Whether a flat contract is a nominal id: a string that is not an enum or const. The one
  brand rule: TypeScript brands it (bin/contracts.exs), `Loka.Core.Contracts` tags it.
  """
  @spec nominal?(map()) :: boolean()
  def nominal?(s),
    do: s["type"] == "string" and not is_map_key(s, "enum") and not is_map_key(s, "const")

  @doc "Checks decoded schema documents (file name => document) and returns the flat contracts."
  @spec flatten!(%{String.t() => term()}) :: %{String.t() => map()}
  def flatten!(docs) do
    defs = for {file, %{"$defs" => ds}} <- docs, {name, s} <- ds, do: {file, name, s}

    case problems(docs, defs) do
      [] -> Map.new(defs, fn {_, name, s} -> {name, rewrite(s)} end)
      ps -> raise ArgumentError, "protocol/ outside the schema subset:\n" <> Enum.join(ps, "\n")
    end
  end

  defp problems(docs, defs) do
    names = Map.new(defs, fn {file, name, s} -> {{file, name}, s} end)

    Enum.flat_map(docs, fn {file, doc} -> document(file, doc) end) ++
      duplicates(defs) ++
      Enum.flat_map(defs, fn {file, name, s} ->
        check(s, "#{file}#/$defs/#{name}", {file, names})
      end)
  end

  defp document(file, %{"$defs" => ds} = doc) when is_map(ds) and map_size(ds) > 0,
    do:
      for(k <- Map.keys(doc) -- ["$defs" | @annotations], do: "#{file}: unsupported keyword #{k}")

  defp document(file, _), do: ["#{file}: not a document with $defs"]

  defp duplicates(defs) do
    for {name, n} <- Enum.frequencies_by(defs, &elem(&1, 1)),
        n > 1,
        do: "#{name}: defined #{n} times"
  end

  defp check(s, at, ctx) when is_map(s) do
    case allowed(s) do
      {:ok, keys} ->
        unknown =
          for k <- Map.keys(s) -- (keys ++ @annotations), do: "#{at}: unsupported keyword #{k}"

        unknown ++ Enum.flat_map(s, fn {k, arg} -> keyword(k, arg, s, "#{at}/#{k}", ctx) end)

      :error ->
        ["#{at}: needs one supported type, or exactly one of $ref, enum, const, oneOf, anyOf"]
    end
  end

  defp check(_, at, _), do: ["#{at}: not a schema object"]

  defp allowed(%{"type" => t}), do: Map.fetch(@by_type, t)

  defp allowed(s) do
    case Enum.filter(@untyped, &Map.has_key?(s, &1)) do
      [k] -> {:ok, [k]}
      _ -> :error
    end
  end

  defp keyword("properties", ps, s, at, ctx) when is_map(ps) do
    required = Map.get(s, "required", [])

    missing =
      for k <- required, not is_map_key(ps, k), do: "#{at}: required #{inspect(k)} not declared"

    missing ++ Enum.flat_map(ps, fn {k, sub} -> check(sub, "#{at}/#{k}", ctx) end)
  end

  defp keyword("required", r, _, at, _), do: ok(is_list(r) and Enum.all?(r, &is_binary/1), at)

  defp keyword("requiredUnless", r, %{"properties" => ps}, at, _)
       when is_map(r) and map_size(r) > 0 do
    entries = Map.to_list(r)
    fields = r |> Map.values() |> hd()

    ok(
      is_list(fields) and fields != [] and
        Enum.all?(fields, &is_map_key(ps, &1)) and
        Enum.all?(entries, fn {key, required} -> is_map_key(ps, key) and required == fields end),
      at
    )
  end

  defp keyword("dependentRequired", r, %{"properties" => ps}, at, _)
       when is_map(r) and map_size(r) > 0 do
    ok(Enum.all?(r, &dependent_entry?(&1, ps)), at)
  end

  defp keyword("exactlyOneRequired", keys, %{"properties" => ps}, at, _) when is_map(ps) do
    ok(
      is_list(keys) and length(keys) >= 2 and keys == Enum.uniq(keys) and
        Enum.all?(keys, &(is_binary(&1) and is_map_key(ps, &1))),
      at
    )
  end

  defp keyword("additionalProperties", a, _, at, ctx) when is_map(a), do: check(a, at, ctx)
  defp keyword("additionalProperties", a, _, at, _), do: ok(a === false, at)

  defp keyword("propertyNames", %{"pattern" => p} = n, s, at, ctx) when map_size(n) == 1,
    do: keyword("pattern", p, s, at <> "/pattern", ctx)

  defp keyword("items", sub, _, at, ctx), do: check(sub, at, ctx)
  defp keyword("oneOf", bs, _, at, ctx) when is_list(bs), do: one_of(bs, at, ctx)

  defp keyword("anyOf", bs, _, at, ctx) when is_list(bs) do
    types = Enum.map(bs, &json_type(&1, ctx, []))
    distinct = length(bs) >= 2 and nil not in types and types == Enum.uniq(types)

    allowed = "object" not in types or Enum.sort(types) == ["null", "object"]

    ok(distinct and allowed, at) ++
      Enum.flat_map(Enum.with_index(bs), fn {b, i} -> check(b, "#{at}/#{i}", ctx) end)
  end

  defp keyword("enum", e, _, at, _),
    do: ok(is_list(e) and e != [] and Enum.all?(e, &scalar?/1), at)

  defp keyword("const", c, _, at, _), do: ok(scalar?(c), at)

  defp keyword("pattern", p, _, at, _) do
    portable = is_binary(p) and :re.run(p, @portable, [:dollar_endonly, capture: :none]) == :match
    ok(portable and match?({:ok, _}, :re.compile(p, [:unicode, :dollar_endonly])), at)
  end

  defp keyword("$ref", ref, _, at, ctx), do: ok(target(ref, ctx) != nil, at)

  defp keyword("type", "object", %{"properties" => _} = s, at, _),
    do: ok(s["additionalProperties"] === false and not map?(s), at)

  defp keyword("type", "object", s, at, _),
    do: ok(is_map(s["additionalProperties"]) and not is_map_key(s, "required"), at)

  defp keyword("type", "array", s, at, _), do: ok(is_map_key(s, "items"), at)
  defp keyword(k, n, _, at, _) when k in @counts, do: ok(is_integer(n) and n >= 0, at)
  defp keyword(k, n, _, at, _) when k in ~w(minimum maximum), do: ok(is_integer(n), at)

  defp keyword(k, _, _, at, _)
       when k in ~w(properties oneOf propertyNames anyOf exactlyOneRequired requiredUnless dependentRequired),
       do: ["#{at}: invalid"]

  defp keyword(_, _, _, _, _), do: []

  defp dependent_entry?({key, fields}, ps) do
    is_map_key(ps, key) and is_list(fields) and fields != [] and
      fields == Enum.uniq(fields) and
      Enum.all?(fields, &(is_binary(&1) and &1 != key and is_map_key(ps, &1)))
  end

  defp ok(true, _), do: []
  defp ok(false, at), do: ["#{at}: invalid"]

  defp map?(s), do: is_map_key(s, "propertyNames") or is_map_key(s, "maxProperties")

  defp scalar?(v), do: is_binary(v) or is_integer(v) or is_boolean(v) or is_nil(v)

  # {file, name} of the contract a $ref names, or nil.
  defp target(ref, {file, names}) when is_binary(ref) do
    with [f, name] <- String.split(ref, "#/$defs/"),
         key = {if(f == "", do: file, else: f), name},
         true <- is_map_key(names, key),
         do: key,
         else: (_ -> nil)
  end

  defp target(_, _), do: nil

  # The JSON type an anyOf branch accepts, following $refs (seen stops a cycle); else nil.
  defp json_type(%{"type" => t}, _, _) when t in ["object" | @scalar_types], do: t

  defp json_type(%{"oneOf" => branches}, _, _) when is_list(branches) do
    if branches != [] and Enum.all?(branches, &match?(%{"type" => "object"}, &1)),
      do: "object",
      else: nil
  end

  defp json_type(%{"$ref" => ref}, {_, names} = ctx, seen) do
    case target(ref, ctx) do
      {f, _} = key ->
        if key in seen, do: nil, else: json_type(names[key], {f, names}, [key | seen])

      nil ->
        nil
    end
  end

  defp json_type(_, _, _), do: nil

  defp one_of(bs, at, ctx) do
    tags = Enum.map(bs, &tag/1)

    discriminator =
      case Enum.uniq_by(tags, &elem(&1, 0)) do
        [{d, _}] when d != nil ->
          if tags == Enum.uniq(tags), do: [], else: ["#{at}: repeated tag"]

        _ ->
          ["#{at}: every branch needs the same one required const property"]
      end

    discriminator ++
      Enum.flat_map(Enum.with_index(bs), fn {b, i} -> check(b, "#{at}/#{i}", ctx) end)
  end

  # {discriminator, value} of an object branch with exactly one const property, else {nil, nil}.
  defp tag(%{"type" => "object", "properties" => ps, "required" => r})
       when is_map(ps) and is_list(r) do
    case for {k, %{"const" => v}} <- ps, do: {k, v} do
      [{k, v}] -> if k in r, do: {k, v}, else: {nil, nil}
      _ -> {nil, nil}
    end
  end

  defp tag(_), do: {nil, nil}

  defp rewrite(%{"$ref" => ref} = s), do: %{s | "$ref" => ref |> String.split("/") |> List.last()}
  defp rewrite(s) when is_map(s), do: Map.new(s, fn {k, v} -> {k, rewrite(v, k)} end)
  defp rewrite(s), do: s

  # Only schema positions are rewritten; `examples`, `enum` and `const` hold values.
  defp rewrite(ps, "properties"), do: Map.new(ps, fn {k, v} -> {k, rewrite(v)} end)
  defp rewrite(bs, k) when k in ~w(oneOf anyOf), do: Enum.map(bs, &rewrite/1)
  defp rewrite(sub, k) when k in ~w(items additionalProperties), do: rewrite(sub)
  defp rewrite(v, _), do: v
end

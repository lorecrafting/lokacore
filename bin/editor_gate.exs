# The editor gate (gui-editor-design §7, §11; in-game-builder-mode §6.8), evaluated by
# bin/toolbox_page.exs with its root, json, read, defs and treatment enum bound; it returns
# {problems, registry}. The Book builder is the only authoring surface. Every top-level field of
# each source kind (a kind with none, the text catalog, is its own path) and every treatment has a
# kernel/ts/play/registry.json row whose `book` create, edit and delete is a file under
# mobile/app/author/build/, `todo`, `generic` (the builder's generic sheet:
# mobile/app/author/generic.test.ts draws and writes every generic row) or `none: <reason>` (a verb
# the builder does not offer, such as a required field's delete); a bare `none` is refused.
# areas/ bundles the other kinds, so their paths cover it. Each kernel/ts/play/parity.json row (a
# builder feature outside the schema) names a `book` file or `todo`. The todos are exactly the todo
# baseline, which only shrinks against main's copy.
# Arguments 4 to 7 after --check: registry.json parity.json todo.txt main_todo.txt
schema_paths =
  for f <- File.ls!(Path.join(root, "schemas/source")),
      f not in ["defs.schema.json", "areas.schema.json"],
      kind = String.replace_suffix(f, ".schema.json", ""),
      def = json.("schemas/source/" <> f)["$ref"] |> String.split("/") |> List.last(),
      fields = for({field, _} <- SchemaPath.props(defs[def], defs, []), uniq: true, do: field),
      p <- if(fields == [], do: [kind], else: Enum.map(fields, &"#{kind}.#{&1}")),
      do: p

schema_paths = Enum.sort(schema_paths ++ for(t <- enum, do: "treatment:#{t}"))
arg = &Enum.at(System.argv(), &1, &2)
editor_path = arg.(4, "kernel/ts/play/registry.json")
editor = json.(editor_path)
# a baseline's lines, each without its `# note`
lines =
  &MapSet.new(
    for(
      l <- String.split(&1, "\n", trim: true),
      do: l |> String.split("#") |> hd() |> String.trim()
    )
  )

parity_path = arg.(5, "kernel/ts/play/parity.json")
parity = json.(parity_path)
todo_path = arg.(6, "test/loka/builder_todo_baseline.txt")
todo_base = lines.(read.(todo_path))
git = &System.cmd("git", &1, cd: root, stderr_to_stdout: true)

# main's copy of a baseline: shrink-only gates --check; generating (merge_resolve, no
# origin/main) skips it
reference = fn path, n ->
  case {System.argv(), Enum.at(System.argv(), n)} do
    {["--check" | _], nil} ->
      if elem(git.(~w(rev-parse --verify -q origin/main)), 1) != 0,
        do: raise("no origin/main to hold #{path} to: git fetch origin main")

      case git.(["show", "origin/main:" <> path]) do
        {text, 0} ->
          lines.(text)

        {out, _} ->
          raise("cannot read origin/main:#{path} to hold it to: #{out}")
      end

    {_, nil} ->
      nil

    {_, p} ->
      lines.(read.(p))
  end
end

# the lines of set and base that differ, and those base adds to main's copy
held = fn set, base, ref, path, word ->
  for(l <- MapSet.difference(set, base), do: "#{path}: #{l}: #{word} but not in the baseline") ++
    for(
      l <- MapSet.difference(base, set),
      do: "#{path}: #{l}: no longer #{word}, delete the line"
    ) ++
    for(
      l <- MapSet.difference(base, ref || base),
      do: "#{path}: #{l}: not in main's baseline; #{word} only shrinks; rebase if main shrank"
    )
end

verbs = ~w(create edit delete)

todo =
  MapSet.new(
    for(p <- schema_paths, v <- verbs, editor[p]["book"][v] == "todo", do: "#{p}.book.#{v}") ++
      for(r <- parity, r["book"] == "todo", do: "parity:#{r["id"]}")
  )

# a safe relative path to a regular file under dir, never a path out of it
file? = &(match?({:ok, _}, Path.safe_relative(&2)) and File.regular?(Path.join([root, &1, &2])))

# `none: <reason>`, a verb the builder does not offer; a bare `none` has no reason
none? = &(is_binary(&1) and String.match?(&1, ~r/^none: \S/))

book = fn
  nil ->
    "missing (todo or a file under mobile/app/author/build/)"

  v when v in ["todo", "generic"] ->
    nil

  "none" <> r = s when r == "" or binary_part(r, 0, 1) == ":" ->
    if(!none?.(s), do: "#{inspect(s)}: none needs a reason, none: <why>")

  s when is_binary(s) ->
    if(!file?.("mobile/app/author/build", s),
      do: "#{s}: no such file under mobile/app/author/build/"
    )

  s ->
    "#{inspect(s)} is not a file or todo"
end

problems =
  for(
    p <- schema_paths,
    v <- verbs,
    m = book.(editor[p]["book"][v]),
    do: "#{editor_path}: #{p}: book #{v} #{m}"
  ) ++
    for(
      p <- Map.keys(editor),
      p not in schema_paths,
      do: "#{editor_path}: #{p}: no such source-schema path"
    ) ++
    for(
      r <- parity,
      m =
        if(r["book"] == "generic" or none?.(r["book"]),
          do:
            "book #{r["book"]}: refused, a builder feature outside the schema has no generic sheet or none",
          else: if(m = book.(r["book"]), do: "book #{m}")
        ),
      do: "#{parity_path}: #{inspect(r["id"])}: #{m}"
    ) ++
    for(
      {id, n} <- Enum.frequencies(for r <- parity, do: r["id"]),
      n > 1 or not is_binary(id),
      do: "#{parity_path}: #{inspect(id)}: ids are unique strings"
    ) ++
    held.(todo, todo_base, reference.(todo_path, 7), todo_path, "todo")

{problems, editor}

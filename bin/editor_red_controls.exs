# Editor gate controls (bin/editor_gate.exs via toolbox_page.exs), evaluated by
# bin/red_controls.exs, which runs the list this returns: a planted registry, parity table, todo
# baseline or main's copy of it, each at tmp/red-editor-<name>.*; the files not planted are the
# committed ones.
root = Path.expand("..", __DIR__)
editor_registry = "kernel/ts/play/registry.json"
parity_table = "kernel/ts/play/parity.json"
todo_baseline = "test/loka/builder_todo_baseline.txt"
editor = JSON.decode!(File.read!(Path.join(root, editor_registry)))
parity = JSON.decode!(File.read!(Path.join(root, parity_table)))
todo = File.read!(Path.join(root, todo_baseline))

# outline.parts with its book create set to v; a todo control plants that row back as todo and
# lists it itself, as no schema row is meant to stay todo
book = &put_in(editor, ["outline.parts", "book", "create"], &1)
listed = &(&1 <> "outline.parts.book.create  # red control\n")
first = &[Map.put(hd(parity), "book", &1) | tl(parity)]

editor_controls =
  for {name, planted, expect} <- [
        # the walker reaches the ambient fields emote@1 declares (loka-8ghm), under if/then/else
        {"rooms-ambient", %{registry: Map.delete(editor, "rooms.ambient")},
         "rooms.ambient: book create missing"},
        {"npcs-ambient", %{registry: Map.delete(editor, "npcs.ambient")},
         "npcs.ambient: book create missing"},
        {"items-ambient", %{registry: Map.delete(editor, "items.ambient")},
         "items.ambient: book create missing"},
        {"treatment", %{registry: Map.delete(editor, "treatment:reverie")},
         "treatment:reverie: book create missing"},
        {"stale", %{registry: Map.put(editor, "rooms.nosuch", editor["rooms.name"])},
         "rooms.nosuch: no such source-schema path"},
        {"book-value", %{registry: book.(3)},
         "outline.parts: book create 3 is not a file or todo"},
        {"none-no-reason",
         %{registry: put_in(editor, ["cartridge.id", "book", "delete"], "none")},
         "cartridge.id: book delete \"none\": none needs a reason"},
        {"book-missing", %{registry: book.("Nope.tsx")},
         "outline.parts: book create Nope.tsx: no such file"},
        {"book-escape", %{registry: book.("../panel.tsx")},
         "outline.parts: book create ../panel.tsx: no such file"},
        {"book-accepted",
         %{
           registry: book.("RedSheet.tsx"),
           sheet: "",
           todo: listed.(todo),
           todo_main: listed.(todo)
         }, "outline.parts.book.create: no longer todo"},
        {"todo-unlisted", %{registry: book.("todo"), todo: todo, todo_main: todo},
         "outline.parts.book.create: todo but not in the baseline"},
        {"todo-grown", %{registry: book.("todo"), todo: listed.(todo), todo_main: todo},
         "outline.parts.book.create: not in main's baseline"},
        {"parity-generic", %{parity: first.("generic")}, "\"hierarchy\": book generic: refused"},
        {"parity-missing", %{parity: first.("Nope.tsx")},
         "\"hierarchy\": book Nope.tsx: no such file"},
        {"parity-duplicate", %{parity: parity ++ [hd(parity)]},
         "\"hierarchy\": ids are unique strings"},
        # a row planted todo, so the plant outlives the last slice that ships one
        {"parity-unlisted", %{parity: first.("todo")},
         "parity:hierarchy: todo but not in the baseline"}
      ] do
    files =
      for {k, v} <- planted,
          into: %{},
          do: {
            if(k == :sheet,
              do: "mobile/app/author/build/RedSheet.tsx",
              else: "tmp/red-editor-#{name}.#{k}"
            ),
            if(is_binary(v), do: v, else: JSON.encode!(v))
          }

    at = &if(planted[&1], do: "tmp/red-editor-#{name}.#{&1}", else: &2)

    {"editor gate: #{name}", files,
     ~w(elixir bin/toolbox_page.exs --check docs/features.json docs/MECHANICS-TOOLBOX.md
        docs/toolbox.gen.json) ++
       [
         at.(:registry, editor_registry),
         at.(:parity, parity_table),
         at.(:todo, todo_baseline),
         at.(:todo_main, todo_baseline)
       ], expect}
  end

# main's todo baseline unreadable (a path main lacks): --check raises instead of skipping shrink-only
unread =
  {"editor gate: main unreadable", %{"tmp/red-editor-unread.todo" => todo},
   ~w(elixir bin/toolbox_page.exs --check docs/features.json docs/MECHANICS-TOOLBOX.md
      docs/toolbox.gen.json #{editor_registry} #{parity_table} tmp/red-editor-unread.todo),
   "cannot read origin/main:tmp/red-editor-unread.todo"}

editor_controls ++ [unread]

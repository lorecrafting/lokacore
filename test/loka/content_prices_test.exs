defmodule Loka.ContentPricesTest do
  use ExUnit.Case, async: true
  setup_all do: %{dir: Loka.ContentSource.copy("cartridges/prices_sampler")}

  # Breaks (toolbox row W11): a stock
  # table compiles with a price per count that does not match its set, a set not
  # led by the offer's item, a flat buy other than the first price, a repeated or unknown item, or a plain offer's item.
  test "a stock table keeps one price per item, the offer's item first", %{
    dir: dir
  } do
    assert {:ok, _, _} = Loka.ContentSource.compile(dir, [])
    at = "npcs/fishmonger.shop.offers[0].stock"

    stock =
      &{"npcs/fishmonger.json",
       fn n -> update_in(n, ["shop", "offers"], fn [o] -> [&1.(o)] end) end}

    for {edits, expected} <- [
          {[stock.(&put_in(&1, ["stock", "buy"], [5, 3]))], {"SCHEMA_VIOLATION", at}},
          {[stock.(&put_in(&1, ["stock", "items"], ["fish_b", "fish_a", "fish_c"]))],
           {"SCHEMA_VIOLATION", at}},
          {[stock.(&Map.put(&1, "buy", 4))], {"SCHEMA_VIOLATION", at}},
          {[stock.(&put_in(&1, ["stock", "items"], ["fish_a", "fish_b", "fish_a"]))],
           {"DUPLICATE_DEFINITION", "#{at}.items"}},
          {[
             {"npcs/fishmonger.json",
              &update_in(&1, ["shop", "offers"], fn [o] ->
                [
                  put_in(o, ["stock", "items"], ["fish_a", "fish_b", "basket"]),
                  %{"item" => "basket", "buy" => 1, "sell" => 1}
                ]
              end)}
           ], {"DUPLICATE_DEFINITION", "#{at}.items"}},
          {[stock.(&put_in(&1, ["stock", "items"], ["fish_a", "fish_b", "nowhere"]))],
           {"UNRESOLVED_REFERENCE", "#{at}.items[2]"}}
        ] do
      assert {:error, diags} = Loka.ContentSource.compile(dir, edits)
      assert expected in Enum.map(diags, &{&1["code"], &1["path"]}), inspect(diags)
    end
  end

  # Breaks: the buy_discount minimum is checked against the flat buy only, not the table (fish_c
  # alone costs 2; twin of the discount rows in kernel/ts/test/prices.test.ts).
  test "a buy discount minimum may not exceed any stock price", %{dir: dir} do
    discount = fn minimum ->
      [
        {"cartridge.json", &put_in(&1, ["requires", "capabilities", "policy"], 1)},
        {"npcs/fishmonger.json",
         fn n ->
           n
           |> put_in(["shop", "buy_discount"], %{
             "friendly" => true,
             "numerator" => 1,
             "denominator" => 2,
             "minimum" => minimum
           })
           |> Map.put("disposition", %{
             "friendly" => %{"op" => "all", "items" => []}
           })
         end}
      ]
    end

    assert {:ok, _, _} = Loka.ContentSource.compile(dir, discount.(2))
    assert {:error, diags} = Loka.ContentSource.compile(dir, discount.(3))

    assert {"RESOURCE_SPEC_INVALID", "npcs/fishmonger.shop"} in Enum.map(
             diags,
             &{&1["code"], &1["path"]}
           ),
           inspect(diags)
  end

  # Break (loka-hcnlh.126 B1): a misspelt offer item is refused at the shop with no target, so its
  # row says the shop "names nothing that exists" and never names the key to fix.
  test "a misspelt offer item is refused at the shop naming its key", %{dir: dir} do
    edits = [
      {"npcs/fishmonger.json",
       &put_in(&1, ["shop", "offers"], [%{"item" => "fsh_a", "buy" => 1, "sell" => 1}])}
    ]

    assert {:error, diags} = Loka.ContentSource.compile(dir, edits)
    assert [diag] = Enum.filter(diags, &(&1["path"] == "npcs/fishmonger.shop")), inspect(diags)
    assert diag["code"] == "UNRESOLVED_REFERENCE"
    assert [line] = Loka.Content.Explain.lines([diag], dir)
    assert line =~ "`fsh_a`", line
  end
end

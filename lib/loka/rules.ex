defmodule Loka.Rules do
  @moduledoc """
  Runs the story rules on the server. The rules are written once, in TypeScript (`kernel/ts/src`);
  `kernel/ts/elixir` writes them as Elixir modules under `Loka.Rules.Gen`, and the modules here give
  those the JavaScript they lean on (docs/system/architecture.md, "Rules in Elixir").

  How a JavaScript value is held:

  - `null` is `nil`; `undefined`, `NaN` and the infinities are atoms; strings, whole numbers and
    booleans are themselves;
  - an array is a list and an object a map with string keys (`Loka.Rules.Obj` for its key order);
  - one that the rules change in place is a cell (`Loka.Rules.Cell`), which reads look through.
  """
  use Boundary,
    deps: [Loka.Core],
    exports: [Arr, Cell, Coll, Loop, Native, Num, Obj, Text, Untyped, Value]

  alias Loka.Rules.Cell

  @doc """
  Calls `rule` and returns what it returned as plain values that hold no cell, or the code of the
  `KernelError` it threw. `base` is a value the result may share parts with (the world before the
  move): those parts are not copied. Not reentrant.
  """
  @spec run((-> term()), term()) :: {:ok, term()} | {:error, String.t()}
  def run(rule, base \\ nil) when is_function(rule, 0) do
    {:ok, Cell.settle(rule.(), base)}
  catch
    :throw, {:js_throw, %{"code" => code}} -> {:error, code}
  after
    Cell.clear()
  end
end

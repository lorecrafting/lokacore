defmodule Loka.Core do
  @moduledoc """
  Pure contract types: the canonical encoder and the protocol schemas' validators. No Phoenix, Ecto, filesystem, network or processes.

  Dependency rules: spec document 02 §1.
  """
  use Boundary, deps: [], exports: [Canonical, Contracts]
end

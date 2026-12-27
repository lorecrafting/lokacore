defmodule Loka.Rules.Text do
  @moduledoc """
  JavaScript strings: lengths and places count UTF-16 units. ASCII text, which is nearly all the
  rules handle, is read as bytes.
  """
  alias Loka.Rules.{Arr, Value}

  @spec size(String.t()) :: non_neg_integer()
  def size(s), do: if(ascii?(s), do: byte_size(s), else: s |> units() |> byte_size() |> div(2))

  @doc "`s[i]`; half of a surrogate pair has no Elixir string and raises."
  @spec at(String.t(), term()) :: String.t() | :undefined
  def at(s, i) when is_integer(i) and i >= 0 do
    if i < size(s), do: part(s, i, 1), else: :undefined
  end

  def at(_, _), do: :undefined

  @spec slice(String.t(), integer(), integer() | :undefined) :: String.t()
  def slice(s, from, to \\ :undefined) do
    {from, count} = Arr.range(from, to, size(s))
    part(s, from, count)
  end

  defp part(s, from, count) do
    if ascii?(s) do
      binary_part(s, from, count)
    else
      <<_::binary>> =
        :unicode.characters_to_binary(binary_part(units(s), from * 2, count * 2), :utf16)
    end
  end

  defp units(s), do: :unicode.characters_to_binary(s, :utf8, :utf16)

  defp ascii?(<<c, rest::binary>>) when c < 128, do: ascii?(rest)
  defp ascii?(rest), do: rest == ""

  @doc "`s.codePointAt(0)`, the only place the kernel reads one."
  @spec code_point(String.t(), 0) :: non_neg_integer()
  def code_point(<<c::utf8, _::binary>>, 0), do: c

  @spec pad_start(String.t(), non_neg_integer(), String.t()) :: String.t()
  def pad_start(s, size, <<_>> = with), do: String.pad_leading(s, size, with)

  @spec replace_all(String.t(), String.t(), String.t()) :: String.t()
  def replace_all(s, from, to), do: String.replace(s, from, to)

  @spec starts?(String.t(), String.t()) :: boolean()
  def starts?(s, prefix), do: String.starts_with?(s, prefix)

  @spec lower(String.t()) :: String.t()
  def lower(s), do: String.downcase(s)

  @spec upper(String.t()) :: String.t()
  def upper(s), do: String.upcase(s)

  @spec trim(String.t()) :: String.t()
  def trim(s), do: String.trim(s)

  @spec split(String.t(), String.t() | Regex.t()) :: [String.t()]
  def split(s, ""), do: String.codepoints(s)
  def split(s, separator), do: String.split(s, separator)

  # ---- patterns ----

  @doc """
  A pattern with JavaScript's meanings: `$` is the very end, and `\\d` and `\\w` are ASCII. Only the
  flag `u` is known.
  """
  @spec regex(String.t(), String.t()) :: Regex.t()
  def regex(source, flags) when flags in ["", "u"] do
    key = {__MODULE__, source}

    with nil <- :persistent_term.get(key, nil) do
      compiled =
        ~r/\\u([0-9a-fA-F]{4})/
        |> Regex.replace(source, "\\x{\\1}")
        |> Regex.compile!([:unicode, :dollar_endonly])

      :persistent_term.put(key, compiled)
      compiled
    end
  end

  @spec test?(Regex.t(), term()) :: boolean()
  def test?(regex, v), do: Regex.match?(regex, Value.str(v))

  @doc "`s.match(regex)`: the match and its groups, or null."
  @spec match(String.t(), Regex.t()) :: [String.t()] | nil
  def match(s, regex), do: Regex.run(regex, s)
end

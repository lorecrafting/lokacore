defmodule Loka.Rules.Text do
  @moduledoc """
  JavaScript strings: lengths and places count UTF-16 units. ASCII text, which is nearly all the
  rules handle, is read as bytes.
  """
  alias Loka.Rules.{Arr, Num, Value}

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

  @doc "`s.replaceAll(from, to)`; `$$` and `$&` in `to` are a dollar and what was found."
  @spec replace_all(String.t(), String.t(), String.t()) :: String.t()
  def replace_all(s, from, to) when from != "" do
    to = if String.contains?(to, "$"), do: replacement(to, from), else: to
    String.replace(s, from, to)
  end

  defp replacement(to, found) do
    if to =~ ~r/\$[`']/, do: raise("no Elixir for the text around a match")
    Regex.replace(~r/\$([$&])/, to, fn _, c -> if c == "$", do: "$", else: found end)
  end

  @spec starts?(String.t(), String.t()) :: boolean()
  def starts?(s, prefix), do: String.starts_with?(s, prefix)

  @spec lower(String.t()) :: String.t()
  def lower(s), do: String.downcase(s, :greek)

  @spec upper(String.t()) :: String.t()
  def upper(s), do: String.upcase(s)

  @spec trim(String.t()) :: String.t()
  def trim(s), do: Regex.replace(regex("^\\s+|\\s+$", ""), s, "")

  @spec split(String.t(), String.t() | Regex.t()) :: [String.t()]
  def split(s, "") do
    parts = String.codepoints(s)
    if length(parts) == size(s), do: parts, else: raise("no Elixir for half a character")
  end

  def split(s, separator) when is_binary(separator), do: String.split(s, separator)

  # JavaScript also lists what a group matched, and cuts otherwise where a pattern matches nothing.
  def split(s, regex) do
    if Regex.source(regex) =~ ~r/\(|\\[bB]/ or Regex.match?(regex, ""),
      do: raise("no Elixir to split by this pattern")

    String.split(s, regex)
  end

  @doc "`Number(v)` of text, a boolean or a number."
  @spec number(term()) :: Num.t()
  def number(n) when is_number(n), do: n
  def number(v) when v in [nil, false], do: 0
  def number(true), do: 1

  def number(text) when is_binary(text) do
    text = trim(text)

    cond do
      text == "" -> 0
      text =~ ~r/\A[+-]?\d+\z/ -> String.to_integer(text)
      text =~ ~r/\A0x[0-9a-f]+\z/i -> text |> binary_slice(2..-1//1) |> String.to_integer(16)
      parts = Regex.run(~r/\A([+-]?)(\d*)\.?(\d*)(e[+-]?\d+)?\z/i, text) -> decimal(parts)
      text in ["Infinity", "+Infinity"] -> :infinity
      text == "-Infinity" -> :neg_infinity
      text =~ ~r/\A0[bo]/i -> raise("no Elixir for the number #{text}")
      true -> :nan
    end
  end

  # JavaScript lets either side of the point be left out, but not both.
  defp decimal([_, _, "", "" | _]), do: :nan

  defp decimal([_, sign, before, rest | exponent]) do
    Num.divide(String.to_float("#{sign}#{zero(before)}.#{zero(rest)}#{exponent}"), 1)
  end

  defp zero(""), do: "0"
  defp zero(digits), do: digits

  # ---- patterns ----

  # What JavaScript calls white space, and the ends of a line, for the inside of `[...]`.
  @spaces "\\t-\\r \\x{a0}\\x{1680}\\x{2000}-\\x{200a}\\x{2028}\\x{2029}\\x{202f}\\x{205f}\\x{3000}\\x{feff}"
  @line_ends "\\n\\r\\x{2028}\\x{2029}"

  @doc """
  A pattern with JavaScript's meanings: `$` is the very end, `\\d` and `\\w` are ASCII, and `\\s` and
  `.` know its spaces and line ends. Only the flag `u` is known.
  """
  @spec regex(String.t(), String.t()) :: Regex.t()
  def regex(source, flags) when flags in ["", "u"] do
    # An empty `[]`, and `\v`, mean something else to Elixir.
    if source =~ ~r/\[\^?\]|\\v/, do: raise("no Elixir for the pattern #{source}")
    key = {__MODULE__, source}

    with nil <- :persistent_term.get(key, nil) do
      compiled = source |> pattern(:out) |> Regex.compile!([:unicode, :dollar_endonly])
      :persistent_term.put(key, compiled)
      compiled
    end
  end

  # `:out` or `:in` a `[...]`.
  defp pattern("", _), do: ""
  defp pattern("\\u" <> <<hex::binary-4, s::binary>>, at), do: "\\x{#{hex}}" <> pattern(s, at)
  defp pattern("\\s" <> s, :out), do: "[#{@spaces}]" <> pattern(s, :out)
  defp pattern("\\s" <> s, :in), do: @spaces <> pattern(s, :in)
  defp pattern("\\S" <> s, :out), do: "[^#{@spaces}]" <> pattern(s, :out)
  defp pattern("." <> s, :out), do: "[^#{@line_ends}]" <> pattern(s, :out)
  defp pattern("[" <> s, :out), do: "[" <> pattern(s, :in)
  defp pattern("[" <> s, :in), do: "\\[" <> pattern(s, :in)
  defp pattern("]" <> s, :in), do: "]" <> pattern(s, :out)

  defp pattern(<<?\\, c::utf8, s::binary>>, at) when c != ?S,
    do: <<?\\, c::utf8>> <> pattern(s, at)

  defp pattern(<<c::utf8, s::binary>>, at) when c != ?\\, do: <<c::utf8>> <> pattern(s, at)

  @spec test?(Regex.t(), term()) :: boolean()
  def test?(regex, v), do: Regex.match?(regex, Value.str(v))

  @doc """
  `s.match(regex)`: the match and its groups, undefined for one that took no part, or null. The list
  ends at the last group that did.
  """
  @spec match(String.t(), Regex.t()) :: [String.t() | :undefined] | nil
  def match(s, regex) do
    found = Regex.run(regex, s, return: :index)

    found &&
      Enum.map(found, fn
        {-1, _} -> :undefined
        {from, size} -> binary_part(s, from, size)
      end)
  end
end

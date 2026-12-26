// The author preview's net under the Book (App.tsx draws it): a page that cannot be drawn says so and offers a way out. Without
// it React unmounts everything, Build included, and the kept playtest blanks every reload (final review F1).
import { Component, type ReactNode } from 'react';
import { Pressable, Text, View } from 'react-native';
import { buildType, space, type } from '../../book/tokens.ts';
import { ink } from './build.ts';

export const WORDS = {
  broken: 'This page could not be drawn. Your files are safe.',
  again: 'Try again',
  restart: 'Start the playtest again',
};
type Props = { children: ReactNode; startOver: () => unknown };

export class Unbroken extends Component<Props, { why?: string }> {
  state: { why?: string } = {};
  static getDerivedStateFromError(e: unknown) {
    return { why: String((e as Error)?.message ?? e) };
  }
  render() {
    const { why } = this.state;
    if (why === undefined) return this.props.children;
    const act = (label: string, go: () => void) => (
      <Pressable key={label} accessibilityRole="button" onPress={go}>
        <Text style={{ ...buildType.strip, color: ink('action') }}>{label}</Text>
      </Pressable>
    );
    const drawn = () => this.setState({ why: undefined });
    return (
      <View style={{ padding: space.page, gap: space.md, alignItems: 'flex-start' }}>
        <Text accessibilityRole="alert" style={{ ...type.body, color: ink('fg') }}>
          {WORDS.broken}
        </Text>
        <Text style={{ ...buildType.note, color: ink('dim') }}>{why}</Text>
        {act(WORDS.again, drawn)}
        {act(WORDS.restart, () => (this.props.startOver(), drawn()))}
      </View>
    );
  }
}

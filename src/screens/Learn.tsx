import { Screen } from '../components/Shell';
import { TopBar, type ScreenProps } from './common';

export function LearnScreen({ back }: ScreenProps) {
  return (
    <Screen>
      <TopBar onBack={back} chip="Learn" />
    </Screen>
  );
}

import { Screen } from '../components/Shell';
import { TopBar, type ScreenProps } from './common';

export function PractiseScreen({ back }: ScreenProps) {
  return (
    <Screen>
      <TopBar onBack={back} chip="Practise" />
    </Screen>
  );
}

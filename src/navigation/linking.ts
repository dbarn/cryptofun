import * as Linking from 'expo-linking';
import { LinkingOptions } from '@react-navigation/native';

import { RootStackParamList } from './types';

export const APP_SCHEME = 'wealthapp';

const linking: LinkingOptions<RootStackParamList> = {
  prefixes: [Linking.createURL('/'), `${APP_SCHEME}://`],
  config: {
    screens: {
      Auth: 'auth',
      MainTabs: {
        path: '',
        screens: {
          Portfolio: 'portfolio',
          Recommendations: 'recommendations',
          Charts: 'charts',
        },
      },
      RecommendationDetail: 'recommendations/:id',
      Feedback: 'feedback',
    },
  },
};

export default linking;

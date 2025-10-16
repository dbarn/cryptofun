import { NavigatorScreenParams } from '@react-navigation/native';

export type MainTabParamList = {
  Portfolio: undefined;
  Recommendations: undefined;
  Charts: undefined;
};

export type RootStackParamList = {
  Auth: undefined;
  MainTabs: NavigatorScreenParams<MainTabParamList> | undefined;
  RecommendationDetail: { id: string };
  Feedback: { contextId?: string } | undefined;
};

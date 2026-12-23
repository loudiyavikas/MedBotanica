import { PredictionResult } from '../services/api';

export type RootStackParamList = {
  AuthLoading: undefined;
  Login: undefined;
  Register: undefined;
  Home: undefined;
  Result: { result: PredictionResult; imageUri: string };
};

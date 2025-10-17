import { fireEvent, render, waitFor } from '@testing-library/react-native';
import React from 'react';

import { submitFeedback } from '../api/client';
import { FeedbackScreen } from '../screens/FeedbackScreen';
import { useAuthStore } from '../store/authStore';

jest.mock('../api/client', () => ({
  submitFeedback: jest.fn(),
}));

const submitFeedbackMock = submitFeedback as jest.MockedFunction<typeof submitFeedback>;

describe('FeedbackScreen', () => {
  beforeEach(() => {
    useAuthStore.setState({
      token: null,
      user: null,
      status: 'idle',
      error: undefined,
      hydrated: true,
    });

    submitFeedbackMock.mockResolvedValue({
      success: true,
      id: 'feedback-1',
      receivedAt: new Date().toISOString(),
    });
  });

  it('submits feedback successfully', async () => {
    const { getByTestId, getByText } = render(
      <FeedbackScreen
        navigation={{ navigate: jest.fn(), setOptions: jest.fn() } as any}
        route={{ key: 'Feedback', name: 'Feedback', params: undefined }}
      />,
    );

    fireEvent.changeText(getByTestId('feedback-message-input'), 'Great insights today.');
    fireEvent.changeText(getByTestId('feedback-email-input'), 'user@example.com');

    fireEvent.press(getByTestId('feedback-submit-button'));

    await waitFor(() => {
      expect(submitFeedbackMock).toHaveBeenCalledWith(
        {
          message: 'Great insights today.',
          sentiment: 'neutral',
          email: 'user@example.com',
        },
        null,
      );
    });

    expect(getByText(/thanks!/i)).toBeTruthy();
  });
});

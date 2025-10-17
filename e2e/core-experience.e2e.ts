describe('Mobile core experience', () => {
  beforeAll(async () => {
    await device.launchApp({ delete: true, newInstance: true });
  });

  it('authenticates and surfaces recommendation detail', async () => {
    await expect(element(by.id('auth-email-input'))).toBeVisible();

    await element(by.id('auth-email-input')).tap();
    await element(by.id('auth-email-input')).replaceText('investor@example.com');
    await element(by.id('auth-password-input')).tap();
    await element(by.id('auth-password-input')).replaceText('password123');
    await element(by.id('auth-submit-button')).tap();

    await waitFor(element(by.id('portfolio-screen')))
      .toBeVisible()
      .withTimeout(20000);

    await element(by.label('Recommendations')).tap();

    await waitFor(element(by.id('recommendation-feed')))
      .toBeVisible()
      .withTimeout(10000);

    await element(by.id('recommendation-rec-1')).tap();

    await waitFor(element(by.id('recommendation-detail')))
      .toBeVisible()
      .withTimeout(10000);

    await element(by.id('recommendation-feedback-button')).tap();

    await waitFor(element(by.id('feedback-screen')))
      .toBeVisible()
      .withTimeout(10000);
  });
});

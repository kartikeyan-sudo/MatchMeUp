const axios = require('axios');
const env = require('../config/env');
const { AppError, mapAppsScriptError } = require('../utils/errors');

const callAppsScript = async (action, payload = {}) => {
  if (!env.appsScriptUrl || !env.appsScriptSecret) {
    throw new AppError(
      'APPS_SCRIPT_URL and APPS_SCRIPT_SECRET must be configured on the backend.',
      500,
      'SERVER_MISCONFIGURED'
    );
  }

  try {
    const response = await axios.post(
      env.appsScriptUrl,
      {
        secret: env.appsScriptSecret,
        action,
        payload
      },
      {
        headers: {
          'Content-Type': 'application/json'
        },
        timeout: 25000,
        maxRedirects: 5
      }
    );

    const data = typeof response.data === 'string'
      ? JSON.parse(response.data)
      : response.data;

    if (!data || data.success !== true) {
      throw mapAppsScriptError(data?.error || `Apps Script action "${action}" failed.`);
    }

    return data.data;
  } catch (error) {
    if (error instanceof AppError) {
      throw error;
    }
    if (error.response) {
      const errMsg = typeof error.response.data === 'string'
        ? error.response.data
        : error.response.data?.error || error.message;
      throw mapAppsScriptError(errMsg);
    }
    throw new AppError(
      `Failed to communicate with Google Apps Script middleware: ${error.message}`,
      502,
      'APPS_SCRIPT_UNREACHABLE'
    );
  }
};

module.exports = { callAppsScript };

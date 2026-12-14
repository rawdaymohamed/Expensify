import { fetchBaseQuery } from "@reduxjs/toolkit/query";
import { signedOut } from "../auth/authSlice.js";

export const createAuthenticatedBaseQuery = (baseUrl) => {
  const baseQuery = fetchBaseQuery({
    baseUrl,
    prepareHeaders: (headers, { getState }) => {
      const token = getState().auth.token;
      if (token) headers.set("authorization", `Bearer ${token}`);
      return headers;
    },
  });

  return async (args, api, extraOptions) => {
    const token = api.getState().auth.token;
    const result = await baseQuery(args, api, extraOptions);

    // Ignore responses belonging to a session that has since been replaced.
    if (result.error?.status === 401 && token && api.getState().auth.token === token) {
      api.dispatch(signedOut());
    }

    return result;
  };
};

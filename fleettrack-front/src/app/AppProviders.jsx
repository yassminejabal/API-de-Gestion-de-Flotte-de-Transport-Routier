import { Provider } from "react-redux";
import { QueryClientProvider } from "@tanstack/react-query";
import { appQueryClient } from "./queryClient";
import { appStore } from "./storeInstance";

export default function AppProviders({
  children,
  store = appStore,
  queryClient = appQueryClient,
})
 {
  return (
    <Provider store={store}>
      <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
    </Provider>
  );
}
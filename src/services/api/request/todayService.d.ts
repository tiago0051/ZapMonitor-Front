type FindTodayRequestData = {
  params: { clientId: string };
  queries: { timezoneOffset: number };
};

type ReturnLostToFlowRequestData = {
  params: { clientId: string; dealId: string };
};

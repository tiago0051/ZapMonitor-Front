// Dois clients OAuth "Web", cada um com o próprio projeto e tela de consentimento no Google Cloud. Os escopos daqui precisam ser
// os mesmos cadastrados lá; o mesmo client id fica no back com o secret
export const googleContants = {
  // Google Agenda: eventos (marcar, remarcar, desmarcar e ver o que está ocupado) e a lista de agendas da conta
  CALENDAR: {
    clientId: import.meta.env.VITE_GOOGLE_OAUTH_CLIENT_ID,
    scope: [
      "openid",
      "email",
      "https://www.googleapis.com/auth/calendar.events",
      "https://www.googleapis.com/auth/calendar.calendarlist.readonly",
    ].join(" "),
    deniedMessage: "O Google não autorizou o acesso à agenda",
  },
  // Anúncios do YouTube pelo Google Ads e, opcional, enviar o vídeo do anúncio ao canal do YouTube
  ADS: {
    clientId: import.meta.env.VITE_GOOGLE_ADS_OAUTH_CLIENT_ID,
    scope: ["openid", "email", "https://www.googleapis.com/auth/adwords", "https://www.googleapis.com/auth/youtube.upload"].join(" "),
    deniedMessage: "O Google não autorizou o acesso ao Google Ads",
  },
};

/** Sem o client próprio, o Google Ads fica desligado e some das telas; volta ao preencher a variável. */
export const isGoogleAdsEnabled = !!googleContants.ADS.clientId;

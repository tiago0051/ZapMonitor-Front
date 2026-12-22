type FindAllWhatsappConfigurationRequestData = {
  params: FindAllWhatsappConfigurationRequesParams;
  queries: PaginateRequestQuery;
};

type FindAllWhatsappConfigurationRequesParams = {
  clientId: string;
};

type CreateWhatsappConfigurationRequestData = {
  params: CreateWhatsappConfigurationRequesParams;
  body: CreateWhatsappConfigurationRequestBody;
};

type CreateWhatsappConfigurationRequestBody = {
  phoneNumber: string;
  phoneNumberId: string;
  authorizationToken: string;
  webhookSecret: string;
};

type CreateWhatsappConfigurationRequesParams = {
  clientId: string;
};

type WhatsappConfigurationRequestParams = {
  clientId: string;
  configurationId: string;
};

type UpdateWhatsappConfigurationTokenRequestData = {
  params: WhatsappConfigurationRequestParams;
  body: { authorizationToken: string };
};

type FindWhatsappNumberUsageRequestData = {
  params: { clientId: string };
};

type CreateWhatsappWebConfigurationRequestData = {
  params: { clientId: string };
};

type WhatsappWebConfigurationRequestData = {
  params: WhatsappConfigurationRequestParams;
};

type DeleteWhatsappConfigurationRequestData = {
  params: { clientId: string; configurationId: string };
};

type FindWhatsappConfigurationWebhookRequestData = {
  params: WhatsappConfigurationRequestParams;
};

type CreateWhatsappMessageCategoryRequestData = {
  params: CreateWhatsappMessageCategoryRequestParams;
  body: CreateWhatsappMessageCategoryRequestBody;
};

type CreateWhatsappMessageCategoryRequestBody = {
  name: string;
};

type CreateWhatsappMessageCategoryRequestParams = {
  clientId: string;
};

//#region findAllContactMessagesInServiceByUser
type FindAllContactMessagesInServiceByUserRequestData = {
  params: FindAllContactMessagesInServiceByUserRequestParams;
  queries: FindAllContactMessagesInServiceByUserRequestQuery;
};

type FindAllContactMessagesInServiceByUserRequestParams = {
  clientId: string;
};

type FindAllContactMessagesInServiceByUserRequestQuery = {
  categoryIds: string[];
  text: string;
};
//#endregion

//#region findAllContactMessagesAwaitServiceByUser
type FindAllContactMessagesAwaitServiceByUserRequestData = {
  params: FindAllContactMessagesAwaitServiceByUserRequestParams;
  queries: FindAllContactMessagesAwaitServiceByUserRequestQuery;
};

type FindAllContactMessagesAwaitServiceByUserRequestParams = {
  clientId: string;
};

type FindAllContactMessagesAwaitServiceByUserRequestQuery = {
  categoryIds: string[];
  text: string;
};
//#endregion

type FindAllWhatsappMessageCategoryRequestData = {
  params: FindAllWhatsappMessageCategoryRequestParams;
  queries: FindAllWhatsappMessageCategoryRequestQuery;
};

type FindAllWhatsappMessageCategoryRequestQuery = PaginateRequestQuery & {
  text: string;
};

type FindAllWhatsappMessageCategoryRequestParams = {
  clientId: string;
};

//#region findAllContacts
type FindAllWhatsappContactMessagesRequestData = {
  queries: FindAllWhatsappContactMessagesRequestQuery;
  params: FindAllWhatsappContactMessagesRequestParams;
};

type FindAllWhatsappContactMessagesRequestParams = {
  clientId: string;
};

type FindAllWhatsappContactMessagesRequestQuery = PaginateRequestQuery & {
  text: string;
  tab: "queue" | "ai" | "mine" | "all";
  serviceGroupId?: string;
};
//#endregion

//#region findContact
type FindWhatsappContactMessageRequestData = {
  params: { clientId: string; contactId: string };
};
//#endregion

//#region findAllContactsStats
type FindAllWhatsappContactMessagesStatsRequestData = {
  params: FindAllWhatsappContactMessagesStatsRequestParams;
  queries: FindAllWhatsappContactMessagesStatsRequestQuery;
};

type FindAllWhatsappContactMessagesStatsRequestQuery = {
  serviceGroupId?: string;
};

type FindAllWhatsappContactMessagesStatsRequestParams = {
  clientId: string;
};
//#endregion

//#region findCountUnreadMessages
type FindCountUnreadMessagesRequestData = {
  params: FindCountUnreadMessagesRequestParams;
};

type FindCountUnreadMessagesRequestParams = {
  clientId: string;
};
//#endregion

//#region findAllWhatsappMessagesByContact
type FindAllWhatsappMessagesByContactRequestData = {
  params: FindAllWhatsappMessagesByContactRequestParams;
  queries: PaginateRequestQuery;
};

type FindAllWhatsappMessagesByContactRequestParams = {
  contactMessageId: string;
  clientId: string;
};
//#endregion

//#region getFileDocumentUploadUrl
type GetFileDocumentUploadUrlRequestData = {
  params: GetFileDocumentUploadUrlRequestParams;
  body: GetFileDocumentUploadUrlRequestBody;
};

type GetFileDocumentUploadUrlRequestParams = {
  contactId: string;
  configurationId: string;
  clientId: string;
  fileType: string;
};

type GetFileDocumentUploadUrlRequestBody = {
  mimeType: string;
  fileSize: number;
  fileName: string;
};
//#endregion

//#region createWhatsappMessage
type CreateWhatsappMessageRequestData = {
  params: CreateWhatsappMessageRequestParams;
  body: CreateWhatsappMessageRequestBody;
};

type CreateWhatsappMessageRequestParams = {
  contactId: string;
  configurationId: string;
  clientId: string;
};

type CreateWhatsappMessageRequestBody = {
  type: string;
  text?: string;
  fileId?: string;
  replyToMessageId?: string;
  // Legenda de imagem, vídeo ou documento
  caption?: string;
};
//#endregion

//#region updateLinkCategoryToContact
type CreateLinkCategoryToContactRequestData = {
  params: CreateLinkCategoryToContactRequestParams;
  body: string[];
};

type CreateLinkCategoryToContactRequestParams = {
  contactId: string;
  clientId: string;
};
//#endregion

//#region findAllMessageCategoriesByUser
type FindAllMessageCategoriesByUserData = {
  queries: FindAllMessageCategoriesByUserQuery;
  params: FindAllMessageCategoriesByUserParams;
};

type FindAllMessageCategoriesByUserParams = {
  clientId: string;
};

type FindAllMessageCategoriesByUserQuery = PaginateRequestQuery & {
  text: string;
};
//#endregion

//#region findContactServiceByContact
type FindWhatsappContactServiceByContactRequestData = {
  params: FindWhatsappContactServiceByContactRequestParams;
};

type FindWhatsappContactServiceByContactRequestParams = {
  contactId: string;
  clientId: string;
};
//#endregion

//#region findAllServicesHistoryByContact
type FindAllWhatsappServicesHistoryByContactRequestData = {
  queries: PaginateRequestQuery;
  params: FindAllWhatsappServicesHistoryByContactRequestParams;
};

type FindAllWhatsappServicesHistoryByContactRequestParams = {
  contactId: string;
  clientId: string;
};
//#endregion

//#region startService
type StartWhatsappServiceRequestData = {
  params: StartWhatsappServiceRequestParams;
};

type StartWhatsappServiceRequestParams = {
  contactId: string;
  clientId: string;
};
//#endregion

//#region forwardService
type ForwardWhatsappServiceRequestData = {
  params: ForwardWhatsappServiceRequestParams;
};

type ForwardWhatsappServiceRequestParams = {
  contactId: string;
  outputId: string;
  clientId: string;
};
//#endregion

//#region transferService
type TransferWhatsappServiceRequestData = {
  params: TransferWhatsappServiceRequestParams;
  // Nota para quem recebe; só vale ao passar para outra pessoa
  body?: { note?: string };
};

type TransferWhatsappServiceToGroupRequestData = {
  params: { contactId: string; serviceGroupId: string; clientId: string };
  body?: { note?: string };
};

type TransferWhatsappServiceRequestParams = {
  contactId: string;
  userId: string;
  clientId: string;
};
//#endregion

//#region endService
type EndWhatsappServiceRequestData = {
  params: EndWhatsappServiceRequestParams;
  body?: EndWhatsappServiceRequestBody;
};

type EndWhatsappServiceRequestBody = {
  // Resultado escolhido nos chips (resolved, sale, noReply, notInterested, forwarded, other)
  outcome?: string;
  annotation?: string;
};

type EndWhatsappServiceRequestParams = {
  contactId: string;
  clientId: string;
};
//#endregion

//#region Update Contact
type UpdateContactRequestData = {
  params: UpdateContactRequestParams;
  body: UpdateContactRequestBody;
};

type UpdateContactRequestParams = {
  contactId: string;
  clientId: string;
};

type UpdateContactRequestBody = {
  surname: string;
};
//#endregion

//#region Send Template
type SendTemplateRequestData = {
  params: SendTemplateRequestParams;
  body: SendTemplateRequestBody;
};

type SendTemplateRequestParams = {
  clientId: string;
  contactId: string;
  configurationId: string;
};

type SendTemplateRequestBody = {
  templateId: string;
  /** Valor de cada variável pela chave de parameters (body.1, header.1, button.0...) */
  variables?: Record<string, string>;
  /** Arquivo do cabeçalho de imagem, vídeo ou documento */
  headerFileId?: string;
};

type GetTemplateHeaderUploadUrlRequestData = {
  params: { clientId: string; configurationId: string; fileType: "image" | "video" | "document" };
  body: GetFileDocumentUploadUrlRequestBody;
};

//#endregion

//#region Send Template To New Contact
type SendTemplateToNewContactRequestData = {
  params: SendTemplateToNewContactRequestParams;
  body: SendTemplateToNewContactRequestBody;
};

type SendTemplateToNewContactRequestParams = {
  clientId: string;
};

type SendTemplateToNewContactRequestBody = SendTemplateRequestBody & {
  phoneNumber: string;
  name?: string;
  configurationId: string;
};
//#endregion

//#region findAllFilesByContact
type FindAllWhatsappFilesByContactRequestData = {
  params: FindAllWhatsappFilesByContactRequestParams;
  queries: PaginateRequestQuery;
};

type FindAllWhatsappFilesByContactRequestParams = {
  contactId: string;
  clientId: string;
};
//#endregion

type CreateWhatsappEmbeddedSignupRequestData = {
  params: CreateWhatsappEmbeddedSignupRequestParams;
  body: CreateWhatsappEmbeddedSignupRequestBody;
};

type CreateWhatsappEmbeddedSignupRequestParams = {
  clientId: string;
};

type CreateWhatsappEmbeddedSignupRequestBody = {
  code: string;
  phoneNumberId: string;
  wabaId: string;
  businessId?: string;
};

type DescribeWhatsappMessageMediaRequestData = {
  params: { clientId: string; contactId: string; messageId: string };
};

type SearchContactMessagesRequestData = {
  params: { clientId: string; contactId: string };
  queries: PaginateRequestQuery & { text: string };
};

type FindInternalNotesRequestData = { params: { clientId: string; contactId: string } };

type CreateInternalNoteRequestData = {
  params: { clientId: string; contactId: string };
  body: { content: string; mentionedUserIds: string[] };
};

type FindMentionableUsersRequestData = { params: { clientId: string } };

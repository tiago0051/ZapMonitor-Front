import { NotFound } from "@/components/not-found";
import { type FC, lazy } from "react";
import { Link, Navigate, Route, Routes, useParams } from "react-router";
import { Button } from "@/components/ui/button";
import { QueryErrorBoundary } from "@/components/query-error-boundary";
import { HomePage } from "../pages/dashboard/home/home";
import { DashboardLayout } from "@/pages/dashboard/layout";
import { ClientProvider } from "@/context/ClientContext/clientProvider";
import { PermissionRoute } from "@/components/permission-route";
import { PlanExpiredScreen } from "@/components/plan/planExpiredScreen";
import { isPlanExpiredError } from "@/components/plan/planExpired";
import { AssistantPage } from "@/pages/dashboard/assistant/assistantPage";

const WhatsappRouter = lazy(() => import("./whatsappRouter"));
const ConfigurationRouter = lazy(() => import("./clientRouter"));
const EmailRouter = lazy(() => import("./emailRouter"));
const MembersRouter = lazy(() => import("./membersRouter"));
const ManagementRouter = lazy(() => import("./managementRouter"));
const CrmRouter = lazy(() => import("./crmRouter"));
const AdsRouter = lazy(() => import("./adsRouter"));
const PostsRouter = lazy(() => import("./postsRouter"));
const StudioRouter = lazy(() => import("./studioRouter"));
const BroadcastsRouter = lazy(() => import("./broadcastsRouter"));
const ContactsRouter = lazy(() => import("./contactsRouter"));
const PlannerRouter = lazy(() => import("./plannerRouter"));
const StrategiesRouter = lazy(() => import("./strategiesRouter"));
const ProposalsPage = lazy(() => import("@/pages/dashboard/proposals/proposalsPage").then((module) => ({ default: module.ProposalsPage })));
const AgencyPage = lazy(() => import("@/pages/dashboard/agency/agencyPage").then((module) => ({ default: module.AgencyPage })));
const OnboardingPage = lazy(() =>
  import("@/pages/dashboard/onboarding/onboardingPage").then((module) => ({ default: module.OnboardingPage })),
);
const InterviewPage = lazy(() =>
  import("@/pages/dashboard/onboarding/interview/interviewPage").then((module) => ({ default: module.InterviewPage })),
);
const FirstCampaignPage = lazy(() =>
  import("@/pages/dashboard/onboarding/campaign/firstCampaignPage").then((module) => ({ default: module.FirstCampaignPage })),
);
const TodayPage = lazy(() => import("@/pages/dashboard/today/todayPage").then((module) => ({ default: module.TodayPage })));
const OffersPage = lazy(() => import("@/pages/dashboard/offers/offersPage").then((module) => ({ default: module.OffersPage })));

export const DashboardRouter: FC = () => {
  const { clientId } = useParams<{ clientId: string }>();

  if (!clientId) return <Navigate to={"/auth/login"} />;

  return (
    <Routes>
      <Route
        element={
          <QueryErrorBoundary
            message="Não foi possível abrir este cliente."
            renderError={(error) => (isPlanExpiredError(error) ? <PlanExpiredScreen /> : null)}
            action={
              <Button variant="link" asChild>
                <Link to="/auth/select_client">Ir para meus clientes</Link>
              </Button>
            }
          >
            <ClientProvider />
          </QueryErrorBoundary>
        }
      >
        <Route element={<DashboardLayout />}>
          <Route index element={<HomePage />} />
          <Route path="configuration/*" element={<ConfigurationRouter />} />
          {/* Todo membro conversa; o assistente age com as permissões de quem está logado */}
          <Route path="assistant" element={<AssistantPage />} />
          {/* Roteiro Começar: todo membro vê o andamento; cada botão respeita a permissão da área */}
          <Route path="comecar" element={<OnboardingPage />} />
          {/* Tela Hoje (o6): todo membro vê; cada item vem do servidor só para quem pode ver a área */}
          <Route path="hoje" element={<TodayPage />} />
          {/* Entrevista e revisão do "Montar tudo"; ler é de todos, responder só quem configura */}
          <Route path="comecar/entrevista" element={<InterviewPage />} />
          {/* Primeira campanha guiada (o4): pedir, aprovar e publicar em um clique; cada botão confere a permissão */}
          <Route path="comecar/campanha" element={<FirstCampaignPage />} />
          <Route
            path="email/*"
            element={
              <PermissionRoute permission="email.view">
                <EmailRouter />
              </PermissionRoute>
            }
          />
          <Route
            path="whatsapp/*"
            element={
              <PermissionRoute permission="whatsapp.chat">
                <WhatsappRouter />
              </PermissionRoute>
            }
          />
          <Route
            path="contacts/*"
            element={
              <PermissionRoute permission="contacts.view">
                <ContactsRouter />
              </PermissionRoute>
            }
          />
          <Route
            path="crm/*"
            element={
              <PermissionRoute permission="crm.view" requiresCrm>
                <CrmRouter />
              </PermissionRoute>
            }
          />
          <Route
            path="ads/*"
            element={
              <PermissionRoute permission="ads.view" requiresAds>
                <AdsRouter />
              </PermissionRoute>
            }
          />
          <Route
            path="posts/*"
            element={
              <PermissionRoute permission="posts.view" requiresOrganic>
                <PostsRouter />
              </PermissionRoute>
            }
          />
          <Route
            path="studio/*"
            element={
              <PermissionRoute anyPermission={["ads.manage", "posts.manage"]} requiresAdsOrOrganic>
                <StudioRouter />
              </PermissionRoute>
            }
          />
          <Route
            path="planner/*"
            element={
              <PermissionRoute permission="planner.view">
                <PlannerRouter />
              </PermissionRoute>
            }
          />
          <Route
            path="proposals"
            element={
              <PermissionRoute permission="crm.view">
                <ProposalsPage />
              </PermissionRoute>
            }
          />
          <Route
            path="offers"
            element={
              <PermissionRoute permission="offers.view">
                <OffersPage />
              </PermissionRoute>
            }
          />
          <Route
            path="strategies/*"
            element={
              <PermissionRoute permission="strategies.view">
                <StrategiesRouter />
              </PermissionRoute>
            }
          />
          <Route
            path="agency"
            element={
              <PermissionRoute permission="agency.view" requiresAgency>
                <AgencyPage />
              </PermissionRoute>
            }
          />
          <Route
            path="broadcasts/*"
            element={
              <PermissionRoute permission="broadcasts.view">
                <BroadcastsRouter />
              </PermissionRoute>
            }
          />
          <Route
            path="management/*"
            // Cada aba da gestão confere a própria permissão (equipe ou relatórios)
            element={<ManagementRouter />}
          />
          <Route
            path="members/*"
            element={
              <PermissionRoute permission="members.manage">
                <MembersRouter />
              </PermissionRoute>
            }
          />
          <Route path="*" element={<NotFound />} />
        </Route>
      </Route>
    </Routes>
  );
};

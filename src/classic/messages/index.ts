import viCommon from "./vi/common.json";
import viNav from "./vi/navigation.json";
import viMenu from "./vi/menu.json";
import viHome from "./vi/home.json";
import viRole from "./vi/role.json";
import viPermission from "./vi/permission.json";
import viShared from "./vi/shared.json";
import viApprovals from "./vi/approvals.json";
import viCases from "./vi/business-cases.json";
import viDemands from "./vi/demands.json";
import viActions from "./vi/my-actions.json";
import viFinance from "./vi/finance.json";
import viProjects from "./vi/projects.json";
import viResources from "./vi/resources.json";
import viPortfolio from "./vi/portfolio.json";
import enCommon from "./en/common.json";
import enNav from "./en/navigation.json";
import enMenu from "./en/menu.json";
import enHome from "./en/home.json";
import enRole from "./en/role.json";
import enPermission from "./en/permission.json";
import enShared from "./en/shared.json";
import enApprovals from "./en/approvals.json";
import enCases from "./en/business-cases.json";
import enDemands from "./en/demands.json";
import enActions from "./en/my-actions.json";
import enFinance from "./en/finance.json";
import enProjects from "./en/projects.json";
import enResources from "./en/resources.json";
import enPortfolio from "./en/portfolio.json";

export const vi = {
  common: viCommon,
  nav: viNav,
  menu: viMenu,
  home: viHome,
  role: viRole,
  permission: viPermission,
  shared: viShared,
  actions: viActions,
  finance: viFinance,
  projects: viProjects,
  resources: viResources,
  portfolio: viPortfolio,
  approvals: viApprovals,
  businessCases: viCases,
  demands: viDemands,
};

export const en = {
  common: enCommon,
  nav: enNav,
  menu: enMenu,
  home: enHome,
  role: enRole,
  permission: enPermission,
  shared: enShared,
  actions: enActions,
  finance: enFinance,
  projects: enProjects,
  resources: enResources,
  portfolio: enPortfolio,
  approvals: enApprovals,
  businessCases: enCases,
  demands: enDemands,
} satisfies typeof vi;

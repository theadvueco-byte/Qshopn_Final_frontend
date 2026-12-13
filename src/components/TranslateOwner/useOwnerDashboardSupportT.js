import { useTranslation } from "react-i18next"

export default function useOwnerDashboardSupportT() {
  const { t } = useTranslation()

  return {
    title: t("ownerDashboardSupport.title"),
    description: t("ownerDashboardSupport.description"),

    prioritySupport: t("ownerDashboardSupport.prioritySupport"),
    standardSupport: t("ownerDashboardSupport.standardSupport"),
    lockedSupport: t("ownerDashboardSupport.lockedSupport"),

    customerQueries: t("ownerDashboardSupport.customerQueries"),
    adminSupport: t("ownerDashboardSupport.adminSupport"),

    priorityLabel: t("ownerDashboardSupport.priorityLabel"),
    standardLabel: t("ownerDashboardSupport.standardLabel"),

    footer: t("ownerDashboardSupport.footer"),

    openTickets: t("ownerDashboardSupport.openTickets"),
    closedTickets: t("ownerDashboardSupport.closedTickets"),
    tickets: t("ownerDashboardSupport.tickets"),
    noTickets: t("ownerDashboardSupport.noTickets"),

    ticketId: t("ownerDashboardSupport.ticketId"),
    customerMessage: t("ownerDashboardSupport.customerMessage"),
    response: t("ownerDashboardSupport.response"),

    created: t("ownerDashboardSupport.created"),
    responded: t("ownerDashboardSupport.responded"),

    reply: t("ownerDashboardSupport.reply"),

    respondTicket: t("ownerDashboardSupport.respondTicket"),
    respondDescription: t("ownerDashboardSupport.respondDescription"),

    ticketStatus: t("ownerDashboardSupport.ticketStatus"),
    inProgress: t("ownerDashboardSupport.inProgress"),
    resolved: t("ownerDashboardSupport.resolved"),

    yourResponse: t("ownerDashboardSupport.yourResponse"),
    responsePlaceholder: t("ownerDashboardSupport.responsePlaceholder"),

    cancel: t("ownerDashboardSupport.cancel"),
    submitResponse: t("ownerDashboardSupport.submitResponse"),
    submitting: t("ownerDashboardSupport.submitting"),
    raiseTicket: t("ownerDashboardSupport.raiseTicket"),
    raiseTicketDesc: t("ownerDashboardSupport.raiseTicketDesc"),

    selectIssueType: t("ownerDashboardSupport.selectIssueType"),
    complaint: t("ownerDashboardSupport.complaint"),
    query: t("ownerDashboardSupport.query"),
    refund: t("ownerDashboardSupport.refund"),
    suggestion: t("ownerDashboardSupport.suggestion"),

    describeIssue: t("ownerDashboardSupport.describeIssue"),

    submitTicket: t("ownerDashboardSupport.submitTicket"),

    noOpenTickets: t("ownerDashboardSupport.noOpenTickets"),
    noClosedTickets: t("ownerDashboardSupport.noClosedTickets"),

    raisedBy: t("ownerDashboardSupport.raisedBy"),

    supportResponse: t("ownerDashboardSupport.supportResponse"),
    resolution: t("ownerDashboardSupport.resolution"),


    validationMessage: t("ownerDashboardSupport.validationMessage")
  }
}
export {
  deliverInquiryByEmail as saveValidatedInquiry,
  type EmailDeliveryOutcome as SaveInquiryOutcome,
} from './inquiryOrchestrator.ts';
export {
  sendInquiryEmail,
  type EmailDeliveryResult,
  type InquiryDeliveryRecord,
} from './emailService.ts';

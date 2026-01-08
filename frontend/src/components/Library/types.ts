// export interface ISentimentKeyPoint {
//   time_marker: string;
//   sentiment: number;
//   event: string;
// }

// export interface ISentiment {
//   overall?: number;
//   start?: number;
//   end?: number;
//   key_points: ISentimentKeyPoint[];
// }

// export interface IGreeting {
//   text: string;
//   timestamp: string;
// }

// export interface IClosing {
//   text: string;
//   timestamp: string;
// }

// type CallStatus = "completed" | "dropped" | "transferred" | "failed";

// export interface IAction {
//   action_type: string;
//   timestamp: string;
// }

// export interface ICommitment {
//   commitment_type: string;
//   timestamp: string;
// }

// type IssueCategory =
//   | "network_connectivity"
//   | "billing"
//   | "hardware"
//   | "service_changes"
//   | "technical_support"
//   | "new_installations"
//   | "account_management"
//   | "product_information"
//   | "other";

// export const IssueCategoryMap: Record<IssueCategory, string> = {
//   network_connectivity: "Network Connectivity",
//   billing: "Billing",
//   hardware: "Hardware",
//   service_changes: "Service Changes",
//   technical_support: "Technical Support",
//   new_installations: "New Installations",
//   account_management: "Account Management",
//   product_information: "Product Information",
//   other: "Other",
// };

// export interface IAgentTone {
//   courtesy_kindness: number;
//   professionalism: number;
//   solution_quality: number;
// }

// export interface ICallReport {
//   id: string;
//   created_at: string;
//   sentiment: ISentiment;
//   representative_greeting?: IGreeting;
//   representative_closing?: IClosing;
//   keywords: string[];
//   call_status: CallStatus;
//   failure_reason?: string;
//   summary: string;
//   transcript: string;
//   actions_detected: IAction[];
//   commitments_detected: ICommitment[];
//   issue_category: IssueCategory;
//   agent_tone: IAgentTone;
//   duration: number;
//   audio_file_path?: string;
// }

// // Custom Field Types
// export interface ICustomField {
//   id: string;
//   field_name: string;
//   display_label: string;
//   data_type: "TEXT" | "NUMBER" | "BOOLEAN" | "SINGLE_SELECT";
//   ai_description: string;
//   is_required: boolean;
//   is_active: boolean;
//   display_order: number;
//   validation_rules?: {
//     min_value?: number;
//     max_value?: number;
//     min_length?: number;
//     max_length?: number;
//     options?: string[];
//   };
//   created_at: string;
//   updated_at: string;
// }

// export interface ICustomFieldCreate {
//   field_name: string;
//   display_label: string;
//   data_type: "TEXT" | "NUMBER" | "BOOLEAN" | "SINGLE_SELECT";
//   ai_description: string;
//   tenant_id: string;
//   is_required?: boolean;
//   display_order?: number;
//   validation_rules?: {
//     min_value?: number;
//     max_value?: number;
//     min_length?: number;
//     max_length?: number;
//     options?: string[];
//   };
// }

// export interface ICustomFieldUpdate {
//   display_label?: string;
//   ai_description?: string;
//   tenant_id?: string;
//   is_required?: boolean;
//   is_active?: boolean;
//   display_order?: number;
//   validation_rules?: {
//     min_value?: number;
//     max_value?: number;
//     min_length?: number;
//     max_length?: number;
//     options?: string[];
//   };
// }

export interface IProject {
  id: string;
  name: string;
  concept_count: number;
}

export interface IConcept {
  id: string;
  project_id: string;
  name: string;
  description: string;
  created_at: string;
}

export interface ILesson {
  id: string;
  concept_id: string;
  content: {
    html: string;
  };
  description_snapshot: string;
  created_at: string;
  updated_at: string;
}

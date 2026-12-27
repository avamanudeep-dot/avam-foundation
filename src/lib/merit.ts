export const SSC_LIMIT = 333;
export const SSC_MIN_MARKS = 590;
export const SALARY_MIN = 100_000;

export type Kind = "fresher" | "ssc";
export const KINDS: Record<Kind, string> = { fresher: "Fresher Achievement", ssc: "SSC Excellence Awards 2027" };

// the timeline of each programme, in order
export const STEPS: Record<Kind, [string, string][]> = {
  fresher: [["submitted", "Application submitted"], ["verification", "Under verification"], ["verified", "Achievement verified"], ["scheduled", "Appreciation scheduled"], ["completed", "Appreciation completed"]],
  ssc: [["registered", "Registration successful"], ["awaiting", "Awaiting SSC results"], ["submitted", "Marksheet submitted"], ["verification", "Under verification"], ["verified", "Achievement verified"], ["scheduled", "Appreciation scheduled"], ["completed", "Appreciation completed"]],
};
export const OTHER_STATUSES: [string, string][] = [["more_docs", "Additional documents needed"], ["not_eligible", "Does not meet the eligibility requirements"]];
export const statusName = (kind: Kind, status: string) => [...STEPS[kind], ...OTHER_STATUSES].find(([key]) => key === status)?.[1] ?? status;

export const METHODS = { courier: "Appreciation reward delivered by courier", venue: "Appreciation at a venue / felicitation event", home: "Appreciation through a home visit" } as const;
export const DELIVERY_FIELDS: Record<keyof typeof METHODS, [string, string, string][]> = {
  courier: [["courier", "Courier name", "text"], ["tracking", "Tracking number", "text"], ["courierStatus", "Delivery status", "text"]],
  venue: [["venue", "Venue address", "text"], ["date", "Date", "date"], ["time", "Time", "time"]],
  home: [["date", "Visit date", "date"], ["team", "Assigned team member", "text"]],
};

// labels for the saved details, in the order shown
export const LABELS: Record<string, string> = {
  name: "Full name", dob: "Date of birth", email: "Email", qualification: "Educational qualification", company: "Company", designation: "Job designation",
  joiningDate: "Joining date", salary: "Monthly salary (₹)", address: "Residential address", pin: "PIN code", state: "State",
  school: "School name", board: "SSC board", hallTicket: "Hall ticket number", marks: "Total marks (out of 600)",
};

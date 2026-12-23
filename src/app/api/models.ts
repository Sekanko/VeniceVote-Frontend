import type { components } from './schema';

type Schemas = components['schemas'];

export type User = Schemas['User'];
export type VoteRule = Schemas['VoteRule'];
export type OptionInput = Schemas['OptionInput'];
export type PollInput = Schemas['PollInput'];
export type Poll = Schemas['Poll'];
export type PollOption = Schemas['PollOption'];
export type Participant = Schemas['Participant'];
export type PollSummary = Schemas['PollSummary'];
export type PollPage = Schemas['PollPage'];
export type Spin = Schemas['Spin'];
export type Slice = Schemas['Slice'];
export type Template = Schemas['Template'];
export type TemplateInput = Schemas['TemplateInput'];
export type Seat = Schemas['Seat'];
export type ChatMessage = Schemas['ChatMessage'];
export type ClientMessage = Schemas['ClientMessage'];
export type ServerMessage = Schemas['ServerMessage'];
export type LogoutResult = Schemas['LogoutResult'];

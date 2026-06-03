import { ConnectorConfig, DataConnectSettings } from 'firebase/data-connect';

export const connectorConfig: ConnectorConfig;
export const dataConnectSettings: DataConnectSettings;

export type TimestampString = string;
export type UUIDString = string;
export type Int64String = string;
export type DateString = string;




export interface Assignment_Key {
  id: UUIDString;
  __typename?: 'Assignment_Key';
}

export interface OperatorLicenseUpdate_Key {
  id: UUIDString;
  __typename?: 'OperatorLicenseUpdate_Key';
}

export interface Operator_Key {
  id: UUIDString;
  __typename?: 'Operator_Key';
}

export interface Remittance_Key {
  id: UUIDString;
  __typename?: 'Remittance_Key';
}

export interface RickshawInsurance_Key {
  id: UUIDString;
  __typename?: 'RickshawInsurance_Key';
}

export interface Rickshaw_Key {
  id: UUIDString;
  __typename?: 'Rickshaw_Key';
}

export interface User_Key {
  id: UUIDString;
  __typename?: 'User_Key';
}


import { type Address } from "viem";
import { type ComponentType } from "react";

export interface ProjectMeta {
  id: string;
  chainId: number;
}

export interface ProjectCardProps {
  address: Address;
  enabled: boolean;
  chainId: number;
}

export interface ProjectModule {
  meta: ProjectMeta;
  Card: ComponentType<ProjectCardProps>;
}

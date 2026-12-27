import { generateAtsWorkbench, simulateAts } from './ats.ts'
import { generateThreeWayWorkbench, simulateThreeWay } from './threeWay.ts'
import type { SimReport, WorkbenchPlay, WorkbenchScenario } from './types.ts'

export function simulateWorkbench(scenario: WorkbenchScenario, play: WorkbenchPlay): SimReport {
  if (scenario.kind === 'threeWay') return simulateThreeWay(scenario, play)
  return simulateAts(scenario, play)
}

export function generateWorkbench(kind: WorkbenchScenario['kind'], seed: number): WorkbenchScenario {
  if (kind === 'threeWay') return generateThreeWayWorkbench(seed)
  return generateAtsWorkbench(seed)
}

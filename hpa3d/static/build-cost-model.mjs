// Manufacturing planning estimates, EUR excluding VAT. These are not supplier
// quotations or structurally equivalent airframes. No flight model is modified.
export const BUILD_COST_DATE = '2026-10-24';
export const BUILD_DEFAULTS = Object.freeze({units:8, hourlyRate:45, annualOverhead:180000, procurementChange:0});
export const BUILD_BASIS = Object.freeze({minStaff:4, paidHours:1600, productiveHours:1400, targetPrice:109000, factoryInvestment:250000});
export const BUILD_OPTIONS = Object.freeze([
  {id:'hybrid', structure:18000, directHours:600, rework:6000},
  {id:'carbon', structure:26000, directHours:750, rework:8000},
  {id:'aluminium', structure:12000, directHours:650, rework:5000},
  {id:'wood', structure:10000, directHours:850, rework:5000},
].map(Object.freeze));

export function evaluateBuildCost(id, changes={}) {
  const option=BUILD_OPTIONS.find(o=>o.id===id);
  if(!option) throw new RangeError('Unknown material option');
  const input={...BUILD_DEFAULTS,...changes};
  const limits={units:[1,12],hourlyRate:[1,200],annualOverhead:[0,1000000],procurementChange:[-25,50]};
  for(const [key,[min,max]] of Object.entries(limits)) {
    const value=input[key];
    if(!Number.isFinite(value)||value<min||value>max||(key==='units'&&!Number.isInteger(value))) throw new RangeError('Invalid '+key);
  }
  const b=BUILD_BASIS, factor=1+input.procurementChange/100;
  // Procurement stress applies to external materials/parts/services and reserves;
  // internal payroll and factory overhead remain separately calculated.
  const external=[['structure',option.structure],['propulsion',8000],['equipment',4000],['acceptance',5000],['rework',option.rework],['warranty',4000]]
    .map(([id,base])=>({id,base,amount:base*factor}));
  const nonPayroll=external.reduce((sum,line)=>sum+line.amount,0);
  const staff=Math.max(b.minStaff,Math.ceil(input.units*option.directHours/b.productiveHours));
  const annualPayroll=staff*b.paidHours*input.hourlyRate;
  const payroll=annualPayroll/input.units, overhead=input.annualOverhead/input.units;
  const workshopSubtotal=nonPayroll+payroll, total=workshopSubtotal+overhead;
  // Aircraft-only views use the same allowances, with no new supplier prices.
  // Active build hours are separated from retained-team paid non-productive time.
  const externalAmount=id=>external.find(line=>line.id===id).amount;
  const materialsAndParts=externalAmount('structure')+externalAmount('propulsion')+externalAmount('equipment');
  const directLabour=option.directHours*input.hourlyRate;
  const buildPreparation=externalAmount('acceptance')+externalAmount('rework');
  const aircraftOnly={materialsAndParts,directLabour,buildPreparation,
    directBuildCost:materialsAndParts+directLabour+buildPreparation,
    warrantyProvision:externalAmount('warranty'),otherPaidLabour:payroll-directLabour,factoryOverhead:overhead};
  const margin=b.targetPrice-total;
  const requiredHours=option.directHours*input.units, availableHours=staff*b.productiveHours;
  return {id,input,directHours:option.directHours,external,nonPayroll,staff,annualPayroll,payroll,overhead,workshopSubtotal,total,margin,aircraftOnly,
    annualSurplus:margin*input.units,marginPercent:margin/b.targetPrice*100,
    annualRecurringCost:total*input.units,requiredHours,availableHours,utilization:requiredHours/availableHours,
    // Procurement-only sensitivity, not a confidence interval or extra contingency.
    sensitivity:{low:nonPayroll*.75+payroll+overhead,high:nonPayroll*1.25+payroll+overhead},
    lines:[...external,{id:'payroll',amount:payroll},{id:'overhead',amount:overhead}]};
}

export function buildCostSnapshot(selected='hybrid',input={}) {
  return {date:BUILD_COST_DATE,currency:'EUR',scope:'Recurring equipped pusher aircraft manufacture; net VAT; European workshop planning assumptions. Excludes initial development, approval, factory investment, financing, tax and export freight/duty. Material alternatives require separate engineering sizing. Supplier price references do not validate the project allowances.',
    aircraftOnlyScope:'Materials/parts includes the airframe, propulsion and equipment allowances. Direct build cost adds active in-house build hours and external inspection/preparation/rework allowances. It excludes warranty provision, paid non-productive time, factory overhead and the initial development/investment exclusions above. Repeat-build estimate, not a first-prototype price or selling price.',
    selected,basis:BUILD_BASIS,options:BUILD_OPTIONS,results:BUILD_OPTIONS.map(o=>evaluateBuildCost(o.id,input))};
}

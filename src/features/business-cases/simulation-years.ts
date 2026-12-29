export interface SimulationYear {
  year: number;
  project: number;
  costs: number;
  runIT: number;
  runNonIT: number;
  benefits: number;
  net: number;
  cumulative: number;
  present: number;
}

// Illustrative annual results, in the run currency. Financial calculations belong to the API.
function year(year: number, project: number, costs: number, runIT: number, runNonIT: number,
  benefits: number, net: number, cumulative: number, present: number): SimulationYear {
  return { year, project, costs, runIT, runNonIT, benefits, net, cumulative, present };
}

export const exampleYears = {
  standard: [
    year(2026, 0, 0, 0, 0, 0, 0, 0, 0),
    year(2027, 24000, 3000, 3000, 0, 12000, -15000, -15000, -13889),
    year(2028, 0, 3000, 3000, 0, 21000, 18000, 3000, 15432),
    year(2029, 0, 3000, 3000, 0, 21000, 18000, 21000, 14289),
    year(2030, 0, 0, 0, 0, 0, 0, 21000, 0),
  ],
  recovery: [
    year(2026, 0, 0, 0, 0, 0, 0, 0, 0),
    year(2027, 182160, 9500, 7500, 2000, 0, -191660, -191660, -177463),
    year(2028, 0, 45000, 36000, 9000, 150000, 105000, -86660, 90021),
    year(2029, 0, 45000, 36000, 9000, 150000, 105000, 18340, 83353),
    year(2030, 0, 45000, 36000, 9000, 150000, 105000, 123340, 70675),
  ],
  chatbot: [
    year(2026, 0, 0, 0, 0, 0, 0, 0, 0),
    year(2027, 175320, 67000, 55000, 12000, 0, -242320, -242320, -224370),
    year(2028, 0, 90000, 90000, 0, 100000, 10000, -232320, 8573),
    year(2029, 0, 90000, 90000, 0, 200000, 110000, -122320, 87322),
    year(2030, 0, 90000, 90000, 0, 342000, 252000, 129680, 181368),
  ],
  home: [
    year(2026, 0, 0, 0, 0, 0, 0, 0, 0),
    year(2027, 186990, 11250, 11250, 0, 0, -198240, -198240, -183556),
    year(2028, 0, 45000, 45000, 0, 210000, 165000, -33240, 141461),
    year(2029, 0, 45000, 45000, 0, 160000, 115000, 81760, 91293),
    year(2030, 0, 45000, 45000, 0, 0, -45000, 36760, -34272),
  ],
  retention: [
    year(2026, 141000, 0, 0, 0, 0, -141000, -141000, -141000),
    year(2027, 169250, 117467, 117467, 0, 110000, -176717, -317717, -163627),
    year(2028, 0, 10000, 10000, 0, 420000, 410000, 92283, 348330),
    year(2029, 0, 10000, 10000, 0, 0, -10000, 82283, -7650),
    year(2030, 0, 10000, 10000, 0, 0, -10000, 72283, -6793),
  ],
};

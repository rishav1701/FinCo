'use server';

/**
 * @fileOverview Explains SIPs and calculates potential returns based on investment scenarios.
 *
 * - explainSipAndCalculateReturns - A function that explains SIPs and calculates returns.
 * - SipExplanationAndCalculationInput - The input type for the explainSipAndCalculateReturns function.
 * - SipExplanationAndCalculationOutput - The return type for the explainSipAndCalculateReturns function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const SipExplanationAndCalculationInputSchema = z.object({
  investmentAmount: z
    .number()
    .describe('The amount to invest periodically in the SIP.'),
  investmentFrequency: z
    .string()
    .describe('The frequency of investment (e.g., monthly, quarterly).'),
  expectedRateOfReturn: z
    .number()
    .describe('The expected annual rate of return on the investment (as a percentage).'),
  investmentDuration: z
    .number()
    .describe('The duration of the investment in years.'),
});
export type SipExplanationAndCalculationInput = z.infer<
  typeof SipExplanationAndCalculationInputSchema
>;

const SipExplanationAndCalculationOutputSchema = z.object({
  sipExplanation: z
    .string()
    .describe('A simple explanation of how SIPs work.'),
  potentialReturns: z
    .number()
    .describe('The calculated potential returns on the SIP investment.'),
  totalInvestment: z
    .number()
    .describe('The total amount invested over the investment duration.'),
});
export type SipExplanationAndCalculationOutput = z.infer<
  typeof SipExplanationAndCalculationOutputSchema
>;

export async function explainSipAndCalculateReturns(
  input: SipExplanationAndCalculationInput
): Promise<SipExplanationAndCalculationOutput> {
  return explainSipAndCalculateReturnsFlow(input);
}

const calculateSipReturns = ai.defineTool({
  name: 'calculateSipReturns',
  description: 'Calculates the potential returns of a SIP investment.',
  inputSchema: SipExplanationAndCalculationInputSchema,
  outputSchema: z.number(),
},
async (input) => {
  const { investmentAmount, expectedRateOfReturn, investmentDuration } = input;
  const monthlyRate = expectedRateOfReturn / 100 / 12;
  const numberOfMonths = investmentDuration * 12;

  let futureValue = 0;
  for (let i = 0; i < numberOfMonths; i++) {
    futureValue = futureValue * (1 + monthlyRate) + investmentAmount;
  }

  return futureValue;
});


const sipExplanationPrompt = ai.definePrompt({
  name: 'sipExplanationPrompt',
  tools: [calculateSipReturns],
  input: {schema: SipExplanationAndCalculationInputSchema},
  output: {schema: SipExplanationAndCalculationOutputSchema},
  prompt: `You are a financial advisor explaining how Systematic Investment Plans (SIPs) work.

  Explain SIPs in simple terms that a common person can understand.  Include the benefits of SIPs, such as rupee cost averaging and the power of compounding.

  Calculate the potential returns of a SIP investment using the calculateSipReturns tool, and display the total investment amount and potential returns.
  
  Investment Amount: {{investmentAmount}}
  Investment Frequency: {{investmentFrequency}}
  Expected Rate of Return: {{expectedRateOfReturn}}
  Investment Duration: {{investmentDuration}}
  `,
});

const explainSipAndCalculateReturnsFlow = ai.defineFlow(
  {
    name: 'explainSipAndCalculateReturnsFlow',
    inputSchema: SipExplanationAndCalculationInputSchema,
    outputSchema: SipExplanationAndCalculationOutputSchema,
  },
  async input => {
    const {output} = await sipExplanationPrompt(input);
    return output!;
  }
);

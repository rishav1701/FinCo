'use server';

/**
 * @fileOverview Predicts investment trends for assets like gold using historical data.
 *
 * - predictInvestmentTrend - A function that predicts investment trends.
 * - InvestmentTrendInput - The input type for the predictInvestmentTrend function.
 * - InvestmentTrendOutput - The return type for the predictInvestmentTrend function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const InvestmentTrendInputSchema = z.object({
  assetType: z
    .string()
    .describe("The type of investment asset, e.g., 'gold', 'silver', etc."),
  historicalData: z
    .string()
    .describe(
      'Historical data for the asset, in a comma-separated value format (CSV) with dates and prices.'
    ),
  predictionYears: z
    .number()
    .describe('The number of years into the future to predict the trend.'),
});
export type InvestmentTrendInput = z.infer<typeof InvestmentTrendInputSchema>;

const InvestmentTrendOutputSchema = z.object({
  trendAnalysis: z
    .string()
    .describe(
      'A detailed analysis of the predicted investment trend, including a description of factors influencing the trend.'
    ),
  graphData: z
    .string()
    .describe(
      'Data suitable for rendering a graph, in JSON format, with date and predicted price pairs.'
    ),
  disclaimer: z
    .string()
    .describe(
      'Important disclaimer that the predictions are not financial advice and should not be used to make investment decisions.'
    ),
});
export type InvestmentTrendOutput = z.infer<typeof InvestmentTrendOutputSchema>;

export async function predictInvestmentTrend(
  input: InvestmentTrendInput
): Promise<InvestmentTrendOutput> {
  return investmentTrendFlow(input);
}

const investmentTrendPrompt = ai.definePrompt({
  name: 'investmentTrendPrompt',
  input: {schema: InvestmentTrendInputSchema},
  output: {schema: InvestmentTrendOutputSchema},
  prompt: `You are an expert financial analyst specializing in predicting investment trends.

  Analyze the historical data for the specified asset and predict its trend for the next {{{predictionYears}}} years.

  Asset Type: {{{assetType}}}
  Historical Data: {{{historicalData}}}

  Provide a detailed trend analysis, graph data in JSON format (date and predicted price pairs), and a disclaimer.

  Ensure the graph data is properly formatted JSON and suitable for rendering a graph.
  The disclaimer must state that the predictions are not financial advice.
  `,
});

const investmentTrendFlow = ai.defineFlow(
  {
    name: 'investmentTrendFlow',
    inputSchema: InvestmentTrendInputSchema,
    outputSchema: InvestmentTrendOutputSchema,
  },
  async input => {
    const {output} = await investmentTrendPrompt(input);
    return output!;
  }
);
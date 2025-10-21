"use server";

/**
 * @fileOverview Fetches real-time currency exchange rates.
 *
 * - getCurrencyExchangeRate - A function that returns the exchange rate between two currencies.
 * - CurrencyExchangeRateInput - The input type for the getCurrencyExchangeRate function.
 * - CurrencyExchangeRateOutput - The return type for the getCurrencyExchangeRate function.
 */

import { ai } from "@/ai/genkit";
import { z } from "genkit";

const CurrencyExchangeRateInputSchema = z.object({
  fromCurrency: z.string().describe("The currency to convert from (e.g., USD)."),
  toCurrency: z.string().describe("The currency to convert to (e.g., EUR)."),
});
export type CurrencyExchangeRateInput = z.infer<typeof CurrencyExchangeRateInputSchema>;

const CurrencyExchangeRateOutputSchema = z.object({
  rate: z.number().describe("The real-time exchange rate."),
});
export type CurrencyExchangeRateOutput = z.infer<typeof CurrencyExchangeRateOutputSchema>;

export async function getCurrencyExchangeRate(
  input: CurrencyExchangeRateInput
): Promise<CurrencyExchangeRateOutput> {
  return currencyExchangeRateFlow(input);
}

const prompt = ai.definePrompt({
  name: "currencyExchangeRatePrompt",
  input: { schema: CurrencyExchangeRateInputSchema },
  output: { schema: CurrencyExchangeRateOutputSchema },
  prompt: `You are a currency exchange expert. Provide the real-time exchange rate for converting {{{fromCurrency}}} to {{{toCurrency}}}. Only provide the numerical rate.

For example, if 1 USD = 0.92 EUR, the rate is 0.92.`,
});

const currencyExchangeRateFlow = ai.defineFlow(
  {
    name: "currencyExchangeRateFlow",
    inputSchema: CurrencyExchangeRateInputSchema,
    outputSchema: CurrencyExchangeRateOutputSchema,
  },
  async (input) => {
    let retries = 3;
    while (retries > 0) {
      try {
        const { output } = await prompt(input);
        return output!;
      } catch (e: any) {
        if (e.message.includes('503 Service Unavailable')) {
          retries--;
          if (retries === 0) {
            throw e; // Rethrow after last retry
          }
          // Wait for a short period before retrying
          await new Promise(resolve => setTimeout(resolve, 1000));
        } else {
          throw e; // Rethrow other errors immediately
        }
      }
    }
    // This should not be reached, but typescript needs a return path.
    throw new Error('Failed to get exchange rate after multiple retries.');
  }
);
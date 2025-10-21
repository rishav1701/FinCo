'use server';

/**
 * @fileOverview A flow that provides personalized savings advice based on user's financial data.
 *
 * - getPersonalizedSavingsAdvice - A function that returns personalized savings advice.
 * - PersonalizedSavingsAdviceInput - The input type for the getPersonalizedSavingsAdvice function.
 * - PersonalizedSavingsAdviceOutput - The return type for the getPersonalizedSavingsAdvice function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const PersonalizedSavingsAdviceInputSchema = z.object({
  income: z.number().describe('The user monthly income.'),
  expenses: z.number().describe('The user monthly expenses.'),
  savingsGoals: z.string().describe('The user savings goals.'),
});
export type PersonalizedSavingsAdviceInput = z.infer<
  typeof PersonalizedSavingsAdviceInputSchema
>;

const PersonalizedSavingsAdviceOutputSchema = z.object({
  advice: z.string().describe('Personalized savings advice for the user.'),
});
export type PersonalizedSavingsAdviceOutput = z.infer<
  typeof PersonalizedSavingsAdviceOutputSchema
>;

export async function getPersonalizedSavingsAdvice(
  input: PersonalizedSavingsAdviceInput
): Promise<PersonalizedSavingsAdviceOutput> {
  return personalizedSavingsAdviceFlow(input);
}

const prompt = ai.definePrompt({
  name: 'personalizedSavingsAdvicePrompt',
  input: {schema: PersonalizedSavingsAdviceInputSchema},
  output: {schema: PersonalizedSavingsAdviceOutputSchema},
  prompt: `You are a personal finance advisor. A user has provided their income, expenses, and savings goals. Provide personalized savings advice to help them achieve their goals.

Income: {{{income}}}
Expenses: {{{expenses}}}
Savings Goals: {{{savingsGoals}}}

Advice:`, // Handlebars syntax
});

const personalizedSavingsAdviceFlow = ai.defineFlow(
  {
    name: 'personalizedSavingsAdviceFlow',
    inputSchema: PersonalizedSavingsAdviceInputSchema,
    outputSchema: PersonalizedSavingsAdviceOutputSchema,
  },
  async (input) => {
    let retries = 3;
    while (retries > 0) {
      try {
        const {output} = await prompt(input);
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
    throw new Error('Failed to get savings advice after multiple retries.');
  }
);

export const generateDocumentContent = (filename: string): string => {
  const lowerFilename = filename.toLowerCase();

  // FIX: Broadened the condition to match any filename containing "budget"
  // This ensures files like "Student Budgeting Basics.pdf" show relevant content.
  if (lowerFilename.includes('budget')) {
    return `Category,Amount,Notes
"Income",5000,"Monthly Salary"
"Rent",-1500,""
"Groceries",-400,""
"Utilities",-150,"Electricity, Water"
"Transport",-100,"Bus Fare"
"Savings",-500,"Emergency Fund"
"Entertainment",-200,"Movies, Dining Out"
"Total Balance",2150,""`;
  }

  if (lowerFilename.includes('expense') && lowerFilename.includes('sheet')) {
    return `Date,Description,Category,Amount
"2024-07-01","Salary",Income,5000
"2024-07-02","Groceries",Food,-85.50
"2024-07-03","Netflix Subscription",Entertainment,-15.99
"2024-07-05","Rent Payment",Housing,-1500
"2024-07-10","Gasoline",Transport,-55.20`;
  }

  if (lowerFilename.includes('investment') && lowerFilename.includes('summary')) {
    return `Investment Portfolio Summary

As of: July 20, 2024

Mutual Funds:
- ABC Blue Chip Fund: $10,000 (Value)
- XYZ Tech Growth Fund: $15,500 (Value)

Stocks:
- AAPL: 5 shares, Current Value: $950
- GOOGL: 2 shares, Current Value: $3,000

Total Portfolio Value: $29,450`;
  }

  return `This is a sample document for "${filename}".

In a real application, this would contain the actual content of the file. For this demonstration, we are showing placeholder text.

Lorem ipsum dolor sit amet, consectetur adipiscing elit, sed do eiusmod tempor incididunt ut labore et dolore magna aliqua. Ut enim ad minim veniam, quis nostrud exercitation ullamco laboris nisi ut aliquip ex ea commodo consequat. Duis aute irure dolor in reprehenderit in voluptate velit esse cillum dolore eu fugiat nulla pariatur. Excepteur sint occaecat cupidatat non proident, sunt in culpa qui officia deserunt mollit anim id est laborum.`;
};

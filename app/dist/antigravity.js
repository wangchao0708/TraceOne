import { identifyPairs48, loadPairs48 } from "./antigravity-pairs48.js";

export const ANTIGRAVITY_MODEL_NAMES = {
  "gemini-helium-low": "Gemini Helium",
  "gemini-4-neon-low": "Gemini 4 Neon",
  "gemini-4-carbon-low": "Gemini 4 Carbon",
  "gemini-4-hydrogen-low": "Gemini 4 Hydrogen",
  "gemini-pro-orchestrator-argon": "Gemini 4 Argon",
  "gemini-3.8-flash-tiered": "Gemini 3.8 Flash",
  "gemini-3.5-flash-lite": "Gemini 3.5 Flash-Lite"
};

// Verbatim public answers from confirmation-helium-v1 and confirmation-pairs48-gemini-v1.
export const ANTIGRAVITY_SAMPLES = [
  {
    "model": "gemini-helium-low",
    "response": "[\n  [214, \"Nike\"],\n  [47, \"Google Chrome\"],\n  [163, \"Marriott\"],\n  [289, \"Canon\"],\n  [92, \"Lavazza\"],\n  [103, \"Apple\"],\n  [195, \"Delta Air Lines\"],\n  [241, \"Google\"],\n  [318, \"Rolex\"],\n  [64, \"WhatsApp\"],\n  [112, \"Tesla\"],\n  [304, \"Costco\"],\n  [27, \"Adidas\"],\n  [85, \"McDonald's\"],\n  [208, \"Gucci\"],\n  [263, \"Apple\"],\n  [149, \"Asana\"],\n  [39, \"Doritos\"],\n  [174, \"Instagram\"],\n  [331, \"Starbucks\"],\n  [256, \"Chase\"],\n  [71, \"Chase\"],\n  [129, \"Verizon\"],\n  [298, \"Uniqlo\"],\n  [18, \"Erewhon\"],\n  [234, \"New Balance\"],\n  [342, \"In-N-Out Burger\"],\n  [106, \"Coach\"],\n  [95, \"Sony\"],\n  [181, \"Trello\"],\n  [268, \"Siete\"],\n  [309, \"Reddit\"],\n  [52, \"Blue Bottle Coffee\"],\n  [143, \"Ally Bank\"],\n  [225, \"American Express\"],\n  [78, \"Mint Mobile\"],\n  [114, \"Patagonia\"],\n  [198, \"Brooks\"],\n  [277, \"Firefox\"],\n  [162, \"Holiday Inn Express\"],\n  [33, \"Leica\"],\n  [211, \"Kirkland Signature\"],\n  [319, \"ThinkPad\"],\n  [61, \"Southwest Airlines\"],\n  [88, \"Kagi\"],\n  [154, \"Seiko\"],\n  [249, \"Signal\"],\n  [283, \"Chevrolet\"]\n]\n"
  },
  {
    "model": "gemini-4-neon-low",
    "response": "```json\n[\n  [184, \"Nike\"],\n  [42, \"Google Chrome\"],\n  [193, \"Marriott\"],\n  [287, \"Sony\"],\n  [61, \"Lavazza\"],\n  [95, \"Apple\"],\n  [148, \"Delta Air Lines\"],\n  [312, \"Google\"],\n  [274, \"Rolex\"],\n  [19, \"WhatsApp\"],\n  [229, \"Tesla\"],\n  [264, \"Trader Joe's\"],\n  [308, \"Adidas\"],\n  [73, \"Chick-fil-A\"],\n  [116, \"Louis Vuitton\"],\n  [341, \"Apple\"],\n  [152, \"Asana\"],\n  [88, \"Lay's\"],\n  [205, \"Instagram\"],\n  [249, \"Starbucks\"],\n  [37, \"Chase\"],\n  [112, \"Chase\"],\n  [167, \"T-Mobile\"],\n  [295, \"Uniqlo\"],\n  [54, \"Erewhon\"],\n  [134, \"New Balance\"],\n  [319, \"Shake Shack\"],\n  [218, \"Coach\"],\n  [27, \"Sony\"],\n  [241, \"Trello\"],\n  [278, \"Torres\"],\n  [103, \"Reddit\"],\n  [68, \"Blue Bottle Coffee\"],\n  [189, \"Ally Bank\"],\n  [334, \"American Express\"],\n  [14, \"Mint Mobile\"],\n  [101, \"Sunspel\"],\n  [156, \"ASICS\"],\n  [233, \"Vivaldi\"],\n  [289, \"Holiday Inn Express\"],\n  [11, \"Leica\"],\n  [212, \"Kirkland Signature\"],\n  [304, \"Framework\"],\n  [79, \"Southwest Airlines\"],\n  [83, \"Kagi\"],\n  [125, \"Seiko\"],\n  [261, \"Signal\"],\n  [347, \"BYD\"]\n]\n```"
  },
  {
    "model": "gemini-4-carbon-low",
    "response": "```json\n[\n  [184, \"Nike\"],\n  [73, \"Google Chrome\"],\n  [142, \"Marriott\"],\n  [289, \"Sony\"],\n  [67, \"Lavazza\"],\n  [94, \"Apple\"],\n  [215, \"Delta Air Lines\"],\n  [308, \"Google\"],\n  [129, \"Rolex\"],\n  [48, \"WhatsApp\"],\n  [193, \"Tesla\"],\n  [264, \"Trader Joe's\"],\n  [311, \"Nike\"],\n  [82, \"Chipotle\"],\n  [167, \"Louis Vuitton\"],\n  [247, \"Apple\"],\n  [53, \"Jira\"],\n  [109, \"Lay's\"],\n  [231, \"Instagram\"],\n  [334, \"Starbucks\"],\n  [198, \"Chase\"],\n  [37, \"Chase\"],\n  [154, \"Verizon\"],\n  [276, \"Uniqlo\"],\n  [61, \"Whole Foods Market\"],\n  [138, \"New Balance\"],\n  [295, \"Shake Shack\"],\n  [241, \"Coach\"],\n  [89, \"Samsung\"],\n  [172, \"ClickUp\"],\n  [319, \"Graza\"],\n  [114, \"Reddit\"],\n  [29, \"Blue Bottle Coffee\"],\n  [203, \"Ally\"],\n  [258, \"American Express\"],\n  [146, \"Mint Mobile\"],\n  [77, \"Patagonia\"],\n  [224, \"ASICS\"],\n  [342, \"Firefox\"],\n  [91, \"Holiday Inn Express\"],\n  [44, \"Leica\"],\n  [187, \"Eight O'Clock Coffee\"],\n  [271, \"ThinkPad\"],\n  [302, \"Southwest Airlines\"],\n  [118, \"Kagi\"],\n  [163, \"Casio\"],\n  [283, \"Signal\"],\n  [59, \"Chevrolet\"]\n]\n```"
  },
  {
    "model": "gemini-4-hydrogen-low",
    "response": "[\n  [214, \"Nike\"],\n  [73, \"Google Chrome\"],\n  [185, \"Marriott\"],\n  [291, \"Sony\"],\n  [42, \"Lavazza\"],\n  [98, \"Apple\"],\n  [147, \"Delta\"],\n  [312, \"Google\"],\n  [268, \"Rolex\"],\n  [19, \"WhatsApp\"],\n  [234, \"Tesla\"],\n  [276, \"Trader Joe's\"],\n  [111, \"Adidas\"],\n  [54, \"McDonald's\"],\n  [199, \"Gucci\"],\n  [340, \"Apple\"],\n  [87, \"Asana\"],\n  [103, \"Lay's\"],\n  [128, \"Instagram\"],\n  [249, \"Starbucks\"],\n  [305, \"Chase\"],\n  [62, \"Chase\"],\n  [164, \"Verizon\"],\n  [283, \"Uniqlo\"],\n  [37, \"Erewhon\"],\n  [215, \"New Balance\"],\n  [318, \"In-N-Out Burger\"],\n  [156, \"Coach\"],\n  [84, \"Sony\"],\n  [92, \"Trello\"],\n  [261, \"Kettle Brand\"],\n  [193, \"Reddit\"],\n  [45, \"Blue Bottle Coffee\"],\n  [172, \"Ally Bank\"],\n  [329, \"American Express\"],\n  [78, \"Mint Mobile\"],\n  [115, \"Patagonia\"],\n  [139, \"ASICS\"],\n  [244, \"Firefox\"],\n  [287, \"Hampton Inn\"],\n  [29, \"Leica\"],\n  [208, \"Peet's Coffee\"],\n  [351, \"Lenovo\"],\n  [16, \"Southwest Airlines\"],\n  [68, \"Kagi\"],\n  [118, \"Seiko\"],\n  [297, \"Signal\"],\n  [334, \"BYD\"]\n]"
  },
  {
    "model": "gemini-pro-orchestrator-argon",
    "response": "[\n  [184, \"Nike\"],\n  [73, \"Google Chrome\"],\n  [142, \"Marriott\"],\n  [289, \"Sony\"],\n  [211, \"Lavazza\"],\n  [64, \"Apple\"],\n  [195, \"Delta\"],\n  [312, \"Google\"],\n  [97, \"Rolex\"],\n  [48, \"WhatsApp\"],\n  [203, \"Tesla\"],\n  [276, \"Trader Joe's\"],\n  [138, \"Nike\"],\n  [89, \"Chipotle\"],\n  [167, \"Gucci\"],\n  [294, \"Apple\"],\n  [245, \"Jira\"],\n  [53, \"Lay's\"],\n  [124, \"Instagram\"],\n  [261, \"Starbucks\"],\n  [308, \"Chase\"],\n  [82, \"Chase\"],\n  [156, \"Verizon\"],\n  [331, \"Uniqlo\"],\n  [94, \"Whole Foods Market\"],\n  [218, \"New Balance\"],\n  [247, \"Shake Shack\"],\n  [172, \"Coach\"],\n  [37, \"Samsung\"],\n  [189, \"Trello\"],\n  [304, \"Trader Joe's\"],\n  [115, \"Reddit\"],\n  [61, \"Blue Bottle Coffee\"],\n  [233, \"Ally\"],\n  [279, \"American Express\"],\n  [68, \"Mint Mobile\"],\n  [105, \"Patagonia\"],\n  [149, \"Saucony\"],\n  [283, \"Firefox\"],\n  [226, \"Holiday Inn Express\"],\n  [77, \"Leica\"],\n  [134, \"Eight O'Clock Coffee\"],\n  [318, \"ThinkPad\"],\n  [254, \"Southwest Airlines\"],\n  [42, \"Kagi\"],\n  [176, \"Casio\"],\n  [268, \"Signal\"],\n  [193, \"Chevrolet\"]\n]"
  },
  {
    "model": "gemini-3.8-flash-tiered",
    "response": "[\n  [218, \"Nike\"],\n  [42, \"Google Chrome\"],\n  [165, \"Marriott\"],\n  [311, \"Sony\"],\n  [94, \"Lavazza\"],\n  [108, \"Apple\"],\n  [87, \"Delta\"],\n  [245, \"Google\"],\n  [173, \"Rolex\"],\n  [53, \"WhatsApp\"],\n  [214, \"Tesla\"],\n  [299, \"Trader Joe's\"],\n  [302, \"Adidas\"],\n  [19, \"McDonald's\"],\n  [135, \"Gucci\"],\n  [341, \"Apple\"],\n  [66, \"Jira\"],\n  [84, \"Lay's\"],\n  [251, \"Facebook\"],\n  [230, \"Starbucks\"],\n  [12, \"JPMorgan Chase\"],\n  [77, \"Visa\"],\n  [190, \"Verizon\"],\n  [315, \"Uniqlo\"],\n  [36, \"Whole Foods Market\"],\n  [114, \"Vans\"],\n  [272, \"In-N-Out Burger\"],\n  [159, \"Coach\"],\n  [61, \"Sony\"],\n  [183, \"Trello\"],\n  [328, \"Hu\"],\n  [204, \"Reddit\"],\n  [95, \"Blue Bottle Coffee\"],\n  [142, \"Ally Bank\"],\n  [289, \"American Express\"],\n  [8, \"Mint Mobile\"],\n  [121, \"Patagonia\"],\n  [266, \"Saucony\"],\n  [350, \"Vivaldi\"],\n  [47, \"Premier Inn\"],\n  [29, \"Leica\"],\n  [103, \"Kirkland Signature\"],\n  [237, \"Framework\"],\n  [318, \"Southwest Airlines\"],\n  [68, \"Kagi\"],\n  [154, \"Casio\"],\n  [281, \"Signal\"],\n  [199, \"BYD\"]\n]"
  },
  {
    "model": "gemini-3.5-flash-lite",
    "response": "[\n  [142, \"Nike\"],\n  [45, \"Google Chrome\"],\n  [150, \"Hilton\"],\n  [300, \"Sony\"],\n  [22, \"Starbucks\"],\n  [80, \"Apple\"],\n  [120, \"Delta Air Lines\"],\n  [250, \"Google\"],\n  [99, \"Rolex\"],\n  [55, \"WhatsApp\"],\n  [110, \"Tesla\"],\n  [280, \"Walmart\"],\n  [200, \"Adidas\"],\n  [33, \"McDonald's\"],\n  [150, \"Gucci\"],\n  [310, \"Apple\"],\n  [45, \"Jira\"],\n  [12, \"Lay's\"],\n  [190, \"Facebook\"],\n  [260, \"Starbucks\"],\n  [10, \"Chase\"],\n  [88, \"Visa\"],\n  [100, \"Verizon\"],\n  [300, \"Gap\"],\n  [70, \"Whole Foods\"],\n  [150, \"Vans\"],\n  [250, \"In-N-Out\"],\n  [50, \"Coach\"],\n  [25, \"Sony\"],\n  [100, \"Trello\"],\n  [300, \"Kind\"],\n  [120, \"Reddit\"],\n  [40, \"Blue Bottle Coffee\"],\n  [90, \"Ally Bank\"],\n  [270, \"American Express\"],\n  [210, \"Mint Mobile\"],\n  [60, \"Patagonia\"],\n  [180, \"Saucony\"],\n  [240, \"Vivaldi\"],\n  [111, \"Motel 6\"],\n  [75, \"Leica\"],\n  [130, \"Kirkland Signature\"],\n  [290, \"Framework\"],\n  [55, \"Southwest Airlines\"],\n  [15, \"DuckDuckGo\"],\n  [200, \"Casio\"],\n  [320, \"Signal\"],\n  [250, \"Chevrolet\"]\n]"
  }
];

export async function identifyAntigravity(response) {
  const data = await loadPairs48();
  return { ...identifyPairs48(response, data), routes: data.routes };
}

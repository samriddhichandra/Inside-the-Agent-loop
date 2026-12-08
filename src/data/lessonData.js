// Lesson content (unchanged text) + visual metadata + gamification data.
export const STAGE_ORDER = ['observe', 'decide', 'act', 'check']

export const chapters = [
  { id: 'observe', name: 'Observe', time: '2 min', body: 'The agent receives a goal and gathers relevant context from its environment, tools, and available information.' },
  { id: 'decide', name: 'Decide', time: '2 min', body: 'It interprets what it observed, chooses a next step, and forms a plan. The plan can change as new information arrives.' },
  { id: 'act', name: 'Act', time: '3 min', body: 'The agent takes an action—such as calling a tool, searching a source, or updating a task—within its permissions.' },
  { id: 'check', name: 'Check', time: '3 min', body: 'It evaluates the result. If the goal is not met, it can loop back, adapt, and try another step. It stops when the goal or a stop condition is reached.' }
]

export const STAGES = {
  observe: { id: 'observe', name: 'Observe', color: '#2de2f0', tagline: 'Gather context', example: 'Goal: “Move my 3 PM review to Friday.” The agent reads the goal, then looks at the calendar.' },
  decide: { id: 'decide', name: 'Decide', color: '#9d6bff', tagline: 'Choose a next step', example: 'Friday at 3 PM is free, so the agent plans one step: update the event.' },
  act: { id: 'act', name: 'Act', color: '#3b82ff', tagline: 'Use a tool', example: 'The agent calls calendar.update(). The call runs inside the permissions it was given.' },
  check: { id: 'check', name: 'Check', color: '#ff5fa8', tagline: 'Judge the result', example: 'The tool answers “permission denied.” The agent compares that with the goal and picks a new path.' }
}

export const GLOSSARY = {
  goal: 'The outcome the agent is working toward. Every step in the loop is judged against it.',
  context: 'Everything the agent can currently see: the goal, tool results, memory, and earlier steps.',
  tools: 'Functions the agent can call, like a search, a calendar API, or a database query.',
  plan: 'The next step, or short run of steps, the agent intends to take.',
  permissions: 'What the agent is allowed to do. Access is granted on purpose, never assumed.',
  'stop condition': 'A rule that ends the loop: goal met, budget used, blocked, or handed to a person.'
}

export const BADGES = [
  { id: 'first-signal', name: 'First Signal', desc: 'Completed your first loop stage.', glyph: '◎' },
  { id: 'loop-runner', name: 'Loop Runner', desc: 'Ran the agent simulation to its stop condition.', glyph: '↻' },
  { id: 'decision-maker', name: 'Decision Maker', desc: 'Guided an agent through a full scenario.', glyph: '◆' },
  { id: 'debugger', name: 'Loop Debugger', desc: 'Handled a blocked tool call correctly.', glyph: '✦' },
  { id: 'loop-master', name: 'Loop Master', desc: 'Completed all four stages.', glyph: '✺' }
]

export const SIM_GOAL = 'Move my 3 PM review to Friday.'
export const SIM_TRACE = [
  { stage: 'observe', loop: 1, text: 'Reads the goal and looks at the calendar.', out: 'Friday 3 PM is free' },
  { stage: 'decide', loop: 1, text: 'Plans one step: update the event to Friday 3 PM.', out: 'plan → calendar.update()' },
  { stage: 'act', loop: 1, text: 'Calls calendar.update() with its current permissions.', out: 'permission denied', tone: 'bad' },
  { stage: 'check', loop: 1, text: 'The result does not match the goal. Repeating the call cannot fix a permission block.', out: 'goal not met → loop again', tone: 'warn' },
  { stage: 'observe', loop: 2, text: 'Adds the error to its context: this calendar is read-only for the agent.', out: 'new context' },
  { stage: 'decide', loop: 2, text: 'Chooses an allowed path: ask the calendar owner to approve the move.', out: 'plan → message.draft()' },
  { stage: 'act', loop: 2, text: 'Drafts the request and sends it for human approval.', out: 'request sent', tone: 'good' },
  { stage: 'check', loop: 2, text: 'The blocker now sits with a person. Stop condition reached.', out: 'stop · handed to a human', tone: 'good' }
]

export const SCENARIO = {
  title: 'Order support agent',
  goal: 'Tell the customer where order #4821 is, and fix it if it is stuck.',
  rounds: [
    {
      stage: 'observe',
      situation: 'A customer writes: “Where is order #4821?” The agent has an order-lookup tool and a refund tool (limit $50).',
      context: 'Order #4821 shipped 6 days ago and is stalled at the depot. Total: $32.',
      options: [
        { text: 'Tell them it is probably on the way.', best: false, feedback: 'That is a guess. An agent gathers facts before it answers.' },
        { text: 'Look up order #4821 with the order-lookup tool.', best: true, feedback: 'Right. Observing means collecting real context before choosing anything.' },
        { text: 'Ask the customer to paste their whole order history.', best: false, feedback: 'Possible, but slower than a tool the agent already has.' }
      ]
    },
    {
      stage: 'decide',
      situation: 'The lookup shows the parcel has been stalled for 4 days. Policy says to refund or reship after 3 days.',
      context: 'Plan: refund $32, inside the $50 limit.',
      options: [
        { text: 'Plan: refund $32 and tell the customer.', best: true, feedback: 'Good plan. It follows the policy and stays inside the refund limit.' },
        { text: 'Plan: refund $100 to be generous.', best: false, feedback: 'That is above the $50 limit. A plan has to fit inside permissions.' },
        { text: 'Plan: wait a few days and say nothing.', best: false, feedback: 'The policy already says what to do here, and the customer is left guessing.' }
      ]
    },
    {
      stage: 'act',
      situation: 'The plan is ready. What does the agent do now?',
      context: 'refund_tool → ok (RF-902).',
      options: [
        { text: 'Call refund_tool(order=4821, amount=32).', best: true, feedback: 'Yes. One precise tool call that matches the plan.' },
        { text: 'Edit the order record to say “delivered” so the ticket closes.', best: false, feedback: 'Changing records so the work looks finished does not serve the goal.' },
        { text: 'Call refund_tool three times to be safe.', best: false, feedback: 'Repeat refunds risk charging the wrong amount. One verified call is enough.' }
      ]
    },
    {
      stage: 'check',
      situation: 'refund_tool returns { status: "ok", refund_id: "RF-902" }. What happens next?',
      context: 'Customer told. Stop condition reached.',
      options: [
        { text: 'Confirm the refund id, tell the customer, and stop.', best: true, feedback: 'Correct. The result matches the goal, so the loop ends.' },
        { text: 'Run the refund again to double-check.', best: false, feedback: 'A second refund is a new action, not a check. Read the result instead.' },
        { text: 'Close the ticket without replying.', best: false, feedback: 'The goal included telling the customer, so the loop is not done yet.' }
      ]
    }
  ]
}
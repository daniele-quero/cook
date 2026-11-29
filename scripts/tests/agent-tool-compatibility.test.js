'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { readRegistry, validateRegistry, renderWrapper } = require('../sync-agent-wrappers');

test('i wrapper dichiarano capacità e limiti dei ruoli per i due harness VS Code', () => {
  const registry = readRegistry();
  validateRegistry(registry);
  const byId = new Map(registry.agents.map((agent) => [agent.id, agent]));

  for (const agent of registry.agents) {
    const tools = agent.copilot.tools;
    assert.ok(tools.includes('read'), `${agent.id}: lettura mancante`);
    if (agent.delegates.length) assert.ok(tools.includes('agent'), `${agent.id}: delega mancante`);
    assert.ok(!tools.includes('*'), `${agent.id}: tutti i tool abilitati`);
    assert.ok(!tools.some((tool) => ['bash', 'powershell', 'view', 'apply_patch', 'task'].includes(tool)),
      `${agent.id}: usa un nome interno invece di un alias condiviso`);
    const wrapper = renderWrapper(agent, 'copilot', byId);
    assert.ok(wrapper.includes(`tools: [${tools.join(', ')}]`));
    assert.doesNotMatch(wrapper, /^hooks:/m);
  }

  for (const id of ['cook-chef', 'cook-chemist', 'cook-biosafety', 'cook-physicist']) {
    const tools = byId.get(id).copilot.tools;
    assert.ok(tools.includes('web') && tools.includes('web/fetch'), `${id}: ricerca e fetch web mancanti`);
    for (const capability of ['edit', 'execute', 'agent']) assert.ok(!tools.includes(capability), `${id}: ${capability} non previsto`);
  }
  assert.ok(!byId.get('cook-writer').copilot.tools.includes('execute'));
  assert.ok(!byId.get('ace-warden').copilot.tools.includes('edit'));
  for (const id of ['cook-orchestrator', 'cook-writer', 'cook-signals-reviewer', 'webapp-orchestrator', 'ace-warden']) {
    const tools = byId.get(id).copilot.tools;
    assert.ok(tools.includes('ask_user') && tools.includes('vscode/askQuestions'), `${id}: conferma interattiva mancante`);
  }
});

export default {
  extends: ['stylelint-config-standard'],
  rules: {
    'selector-class-pattern': null,
    'custom-property-pattern': '^[a-z][a-z0-9-]*$',
    'declaration-block-no-redundant-longhand-properties': null,
    'no-descending-specificity': null,
    'color-function-notation': 'modern',
    'media-feature-range-notation': null,
    'font-family-name-quotes': null,
    'font-weight-notation': null,
    'custom-property-empty-line-before': null,
    'rule-empty-line-before': null,
    'declaration-empty-line-before': null,
  },
};

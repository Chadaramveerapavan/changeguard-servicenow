// Business Rule: ChangeGuard Clear AI Explanation
// Table: change_request | When: before | Order: 5 | Insert + Update
// Filter: Configuration item changes AND Configuration item is empty
(function executeRule(current, previous /*null when async*/ ) {

    current.setValue('u_changeguard_ai_explanation', '');

})(current, previous);

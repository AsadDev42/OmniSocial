## ADDED Requirements

### Requirement: Record the result of an unclear delivery
The Queue SHALL mark a post whose delivery is not confirmed and SHALL let a person who may manage it record whether it was published, without sending the post.

#### Scenario: The post is live
- **WHEN** the person records that the post is published and the server confirms that the saved post is the one that was sent
- **THEN** the post becomes Posted and no new attempt is made

#### Scenario: The post is not live
- **WHEN** the person records that the post is not there
- **THEN** the hold ends, nothing is sent, and Requeue appears only if the server allows a new attempt

#### Scenario: The attempt changed
- **WHEN** the attempt on the server is no longer the one shown
- **THEN** nothing is recorded and the current record is loaded

#### Scenario: The bell
- **WHEN** a delivery is held and the bell lists what needs attention
- **THEN** it asks the person to check the post and does not call it "not published"
